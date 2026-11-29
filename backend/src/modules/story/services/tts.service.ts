import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const WebSocket = require('ws');

/** 讯飞在线语音合成（TTS）WebSocket 接口 */
const TTS_HOST = 'tts-api.xfyun.cn';
const TTS_PATH = '/v2/tts';

/** 音色：xiaoyan 女声，aisjiuxu 男声 */
const VOICE_MAP: Record<number, string> = {
  1: 'xiaoyan',
  2: 'aisjiuxu',
  3: 'aisxping',
  4: 'aisbabyxu',
};

/**
 * 语音合成服务（讯飞在线语音合成 WebSocket 接口）
 * 复用已有的 XFYUN_APP_ID / XFYUN_API_KEY / XFYUN_API_SECRET 凭据，
 * 无需额外申请，按文字量计费。
 * 文档: https://www.xfyun.cn/doc/tts/online_tts/API.html
 */
@Injectable()
export class TtsService {
  private readonly logger = new Logger(TtsService.name);
  private readonly appId: string;
  private readonly apiKey: string;
  private readonly apiSecret: string;

  constructor(private configService: ConfigService) {
    this.appId = this.configService.get<string>('XFYUN_APP_ID') || '';
    this.apiKey = this.configService.get<string>('XFYUN_API_KEY') || '';
    this.apiSecret = this.configService.get<string>('XFYUN_API_SECRET') || '';
  }

  isConfigured(): boolean {
    return Boolean(this.appId && this.apiKey && this.apiSecret);
  }

  /**
   * 将文本合成为 mp3 文件，返回后端可访问的 URL
   * @param text 待合成文本
   * @param voiceStyle 音色：1女声(默认) 2男声 3女声 4童声
   */
  async synthesize(text: string, voiceStyle: number = 1): Promise<string> {
    if (!this.isConfigured()) {
      throw new ServiceUnavailableException('语音合成服务未配置');
    }

    const cleanText = (text || '').replace(/\s+/g, ' ').trim();
    if (!cleanText) {
      throw new ServiceUnavailableException('没有可朗读的内容');
    }
    // 讯飞单次合成有长度限制，自传按前 3000 字朗读，避免超限与超长计费
    const limitedText = cleanText.slice(0, 3000);

    const audioBuffer = await this.requestTts(limitedText, VOICE_MAP[voiceStyle] || 'xiaoyan');
    return this.saveAudio(audioBuffer);
  }

  /** 调用讯飞 TTS WebSocket 接口，返回完整音频二进制 */
  private async requestTts(text: string, vcn: string): Promise<Buffer> {
    const wsUrl = this.buildAuthUrl();

    return new Promise<Buffer>((resolve, reject) => {
      const ws = new WebSocket(wsUrl);
      const chunks: Buffer[] = [];
      let settled = false;

      const finish = (error?: Error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        try {
          ws.close();
        } catch {
          /* ignore */
        }
        if (error) reject(error);
        else if (!chunks.length) reject(new ServiceUnavailableException('语音合成未返回音频'));
        else resolve(Buffer.concat(chunks));
      };

      const timeout = setTimeout(() => finish(new Error('语音合成超时')), 30000);

      ws.on('open', () => {
        ws.send(
          JSON.stringify({
            common: { app_id: this.appId },
            business: {
              aue: 'lame', // mp3
              auf: 'audio/L16;rate=16000',
              vcn,
              tte: 'UTF8',
            },
            data: {
              status: 2, // 一次性发送全部文本
              text: Buffer.from(text, 'utf8').toString('base64'),
            },
          }),
        );
      });

      ws.on('message', (data: Buffer) => {
        try {
          const response = JSON.parse(data.toString());
          if (response.code !== 0) {
            this.logger.error(`TTS失败: ${response.code} ${response.message}`);
            finish(new Error(response.message || '语音合成失败'));
            return;
          }
          if (response.data?.audio) {
            chunks.push(Buffer.from(response.data.audio, 'base64'));
          }
          if (response.data?.status === 2) {
            finish();
          }
        } catch (e: any) {
          finish(new Error(`语音合成响应解析失败: ${e.message}`));
        }
      });

      ws.on('error', (error: Error) => finish(error));
      ws.on('close', () => {
        if (!settled) finish();
      });
    });
  }

  /** 保存音频到 uploads/audio，返回可访问 URL */
  private async saveAudio(buffer: Buffer): Promise<string> {
    const uploadDir = path.join(process.cwd(), 'uploads', 'audio');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const filename = `tts_${Date.now()}_${crypto.randomBytes(6).toString('hex')}.mp3`;
    const filePath = path.join(uploadDir, filename);
    fs.writeFileSync(filePath, buffer);

    const serverUrl = this.configService.get<string>('SERVER_URL') || 'http://localhost:3001';
    const url = `${serverUrl.replace(/\/$/, '')}/uploads/audio/${filename}`;
    this.logger.log(`语音合成完成: ${url} (${buffer.length} bytes)`);
    return url;
  }

  /** 生成鉴权 URL（讯飞 WebSocket 接口签名） */
  private buildAuthUrl(): string {
    const date = new Date().toUTCString();
    const signatureOrigin = `host: ${TTS_HOST}\ndate: ${date}\nGET ${TTS_PATH} HTTP/1.1`;
    const signature = crypto
      .createHmac('sha256', this.apiSecret)
      .update(signatureOrigin)
      .digest('base64');

    const authorizationOrigin = `api_key="${this.apiKey}", algorithm="hmac-sha256", headers="host date request-line", signature="${signature}"`;
    const authorization = Buffer.from(authorizationOrigin).toString('base64');

    return `wss://${TTS_HOST}${TTS_PATH}?authorization=${authorization}&date=${encodeURIComponent(date)}&host=${TTS_HOST}`;
  }
}
