import { Injectable, Logger, ServiceUnavailableException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import axios from 'axios';
import { URL } from 'url';
import * as fs from 'fs';
import * as path from 'path';
import * as net from 'net';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { lookup } from 'dns/promises';
import { resolveFfmpegPath } from '../../../common/utils/ffmpeg';

const execFilePromise = promisify(execFile);
const dnsLookup = lookup;

// eslint-disable-next-line @typescript-eslint/no-var-requires
const WebSocket = require('ws');

/**
 * 讯飞语音识别服务
 * 实现语音转文字功能
 * 文档: https://www.xfyun.cn/doc/asr/voicedictation/API.html
 */
@Injectable()
export class SpeechRecognitionService {
  private readonly logger = new Logger(SpeechRecognitionService.name);
  private readonly appId: string;
  private readonly apiKey: string;
  private readonly apiSecret: string;
  private readonly apiUrl: string;
  private readonly enableMock: boolean;

  constructor(private configService: ConfigService) {
    this.appId = this.configService.get<string>('XFYUN_APP_ID') || '';
    this.apiKey = this.configService.get<string>('XFYUN_API_KEY') || '';
    this.apiSecret = this.configService.get<string>('XFYUN_API_SECRET') || '';
    this.apiUrl = 'wss://iat-api.xfyun.cn/v2/iat'; // 语音听写 API
    this.enableMock =
      this.configService.get<string>('ENABLE_MOCK_SPEECH') === 'true';
  }

  /**
   * 识别语音文件
   * @param audioUrl 音频文件 URL
   * @returns 识别的文字
   */
  async recognizeAudio(audioUrl: string): Promise<string> {
    try {
      const env = this.configService.get<string>('NODE_ENV');
      if (this.enableMock && env === 'development') {
        this.logger.log('[显式模拟模式] 语音识别');
        return this.getMockResult();
      }

      if (!this.appId || !this.apiKey || !this.apiSecret) {
        throw new ServiceUnavailableException('语音识别服务未配置');
      }

      this.logger.log(`开始语音识别: ${audioUrl}`);

      // 1. 下载音频文件
      const audioBuffer = await this.downloadAudio(audioUrl);
      this.logger.log(`音频文件下载完成，大小: ${audioBuffer.length} bytes`);

      // 2. 转换音频格式为 PCM
      const pcmBuffer = await this.convertToPCM(audioBuffer);
      this.logger.log(`音频格式转换完成，PCM 大小: ${pcmBuffer.length} bytes`);

      // 3. 调用讯飞语音识别 API
      const result = await this.callIatAPI(pcmBuffer);
      
      this.logger.log(`语音识别完成，结果: ${result}`);
      return result;

    } catch (error) {
      this.logger.error(`语音识别失败: ${error.message}`);
      
      throw new ServiceUnavailableException('语音识别服务暂时不可用，请稍后重试');
    }
  }

  /**
   * 校验客户端传入的音频地址，阻断 SSRF
   * 仅允许 http(s)，且解析后的目标 IP 不得落在内网/环回/链路本地/保留网段。
   */
  private async assertSafeAudioUrl(audioUrl: string): Promise<URL> {
    let parsed: URL;
    try {
      parsed = new URL(audioUrl);
    } catch {
      throw new BadRequestException('语音地址格式不正确');
    }

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new BadRequestException('仅支持 http/https 语音地址');
    }

    const host = parsed.hostname;
    // 先解析出 IP（域名也一并校验，防止 DNS 指向内网）
    let addresses: string[] = [];
    if (net.isIP(host)) {
      addresses = [host];
    } else {
      try {
        const resolved = await dnsLookup(host, { all: true });
        addresses = resolved.map((r) => r.address);
      } catch {
        throw new BadRequestException('无法解析语音地址');
      }
    }

    if (addresses.length === 0) {
      throw new BadRequestException('无法解析语音地址');
    }

    for (const address of addresses) {
      if (this.isPrivateAddress(address)) {
        throw new BadRequestException('语音地址不合法');
      }
    }

    return parsed;
  }

  /**
   * 判断 IP 是否属于内网/环回/链路本地/保留网段
   */
  private isPrivateAddress(address: string): boolean {
    if (net.isIPv4(address)) {
      const [a, b] = address.split('.').map(Number);
      if (a === 10) return true;                       // 10.0.0.0/8
      if (a === 127) return true;                      // 环回
      if (a === 0) return true;                        // 0.0.0.0/8
      if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
      if (a === 192 && b === 168) return true;         // 192.168.0.0/16
      if (a === 169 && b === 254) return true;         // 链路本地 / 云元数据
      if (a === 100 && b >= 64 && b <= 127) return true; // 运营商级 NAT
      return false;
    }

    if (net.isIPv6(address)) {
      const lower = address.toLowerCase();
      if (lower === '::1' || lower === '::') return true;
      if (lower.startsWith('fe80')) return true;       // 链路本地
      if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // 唯一本地
      // IPv4-mapped：::ffff:127.0.0.1 等
      const mapped = lower.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
      if (mapped) return this.isPrivateAddress(mapped[1]);
      return false;
    }

    return true; // 无法识别的地址一律拒绝
  }

  /**
   * 下载音频文件
   */
  private async downloadAudio(audioUrl: string): Promise<Buffer> {
    try {
      await this.assertSafeAudioUrl(audioUrl);

      const response = await axios.get(audioUrl, {
        responseType: 'arraybuffer',
        timeout: 30000, // 30秒超时
        maxRedirects: 0, // 禁止跟随跳转，避免绕过上面的地址校验
        maxContentLength: 20 * 1024 * 1024, // 20MB 上限
      });

      return Buffer.from(response.data);
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(`下载音频失败: ${error.message}`);
      throw new BadRequestException('无法下载音频文件');
    }
  }

  /**
   * 转换音频为 PCM 格式
   * 讯飞要求：16kHz 采样率，16bit 位深，单声道，PCM 格式
   */
  private async convertToPCM(audioBuffer: Buffer): Promise<Buffer> {
    try {
      // 创建临时文件目录
      const tempDir = path.join(process.cwd(), 'temp');
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }

      const timestamp = Date.now();
      const inputFile = path.join(tempDir, `input_${timestamp}.mp3`);
      const outputFile = path.join(tempDir, `output_${timestamp}.pcm`);

      try {
        // 写入临时文件
        fs.writeFileSync(inputFile, audioBuffer);

        // 使用 FFmpeg 转换（execFile + 参数数组，不经过 shell，杜绝命令注入）
        // -i: 输入文件
        // -ar 16000: 采样率 16kHz
        // -ac 1: 单声道
        // -f s16le: PCM 16bit 小端序格式
        await execFilePromise(resolveFfmpegPath(), [
          '-i', inputFile,
          '-ar', '16000',
          '-ac', '1',
          '-f', 's16le',
          outputFile,
        ]);
        
        // 读取转换后的文件
        const pcmBuffer = fs.readFileSync(outputFile);
        
        // 清理临时文件
        fs.unlinkSync(inputFile);
        fs.unlinkSync(outputFile);
        
        return pcmBuffer;
      } catch (error) {
        // 清理临时文件
        if (fs.existsSync(inputFile)) {
          try { fs.unlinkSync(inputFile); } catch (e) { /* ignore */ }
        }
        if (fs.existsSync(outputFile)) {
          try { fs.unlinkSync(outputFile); } catch (e) { /* ignore */ }
        }
        throw error;
      }
    } catch (error) {
      this.logger.error(`音频转换失败: ${error.message}`);
      throw new BadRequestException('音频格式转换失败');
    }
  }

  /**
   * 调用讯飞语音听写 API
   */
  private async callIatAPI(audioBuffer: Buffer): Promise<string> {
    return new Promise((resolve, reject) => {
      try {
        // 生成鉴权 URL
        const authUrl = this.generateAuthUrl();
        this.logger.log('WebSocket 连接中...');

        // 建立 WebSocket 连接
        const ws = new WebSocket(authUrl);
        
        let result = '';
        let timeout: NodeJS.Timeout;

        // 设置超时（30秒）
        timeout = setTimeout(() => {
          ws.close();
          reject(new Error('语音识别超时'));
        }, 30000);

        // 连接打开
        ws.on('open', () => {
          this.logger.log('WebSocket 连接成功，开始发送音频');
          
          // 发送音频数据
          this.sendAudio(ws, audioBuffer);
        });

        // 接收消息
        ws.on('message', (data: Buffer) => {
          try {
            const response = JSON.parse(data.toString());
            
            if (response.code !== 0) {
              this.logger.error(`识别错误: ${response.message}`);
              clearTimeout(timeout);
              ws.close();
              reject(new Error(response.message || '识别失败'));
              return;
            }

            // 解析识别结果
            if (response.data && response.data.result) {
              const text = this.parseResult(response.data.result);
              result += text;
            }

            // 识别完成
            if (response.data && response.data.status === 2) {
              this.logger.log('识别完成');
              clearTimeout(timeout);
              ws.close();
              resolve(result || '未识别到内容');
            }
          } catch (error) {
            this.logger.error(`解析响应失败: ${error.message}`);
          }
        });

        // 连接错误
        ws.on('error', (error: Error) => {
          this.logger.error(`WebSocket 错误: ${error.message}`);
          clearTimeout(timeout);
          reject(error);
        });

        // 连接关闭
        ws.on('close', () => {
          this.logger.log('WebSocket 连接关闭');
          clearTimeout(timeout);
          if (!result) {
            resolve('未识别到内容');
          }
        });

      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * 发送音频数据
   */
  private sendAudio(ws: WebSocket, audioBuffer: Buffer) {
    const frameSize = 1280; // 每帧大小（40ms 音频）
    let status = 0; // 0: 首帧, 1: 中间帧, 2: 尾帧

    // 首帧参数
    const firstFrame = {
      common: {
        app_id: this.appId,
      },
      business: {
        language: 'zh_cn',
        domain: 'iat',
        accent: 'mandarin',
        vad_eos: 2000,
        dwa: 'wpgs', // 可选值：wpgs（无标点）, pgs（有标点）
      },
      data: {
        status: 0,
        format: 'audio/L16;rate=16000',
        encoding: 'raw',
        audio: audioBuffer.slice(0, frameSize).toString('base64'),
      },
    };

    // 发送首帧
    ws.send(JSON.stringify(firstFrame));
    this.logger.log('发送首帧');

    let offset = frameSize;

    // 发送中间帧
    const sendInterval = setInterval(() => {
      if (offset >= audioBuffer.length) {
        // 发送尾帧
        const lastFrame = {
          data: {
            status: 2,
            format: 'audio/L16;rate=16000',
            encoding: 'raw',
            audio: '',
          },
        };
        ws.send(JSON.stringify(lastFrame));
        this.logger.log('发送尾帧');
        clearInterval(sendInterval);
        return;
      }

      const frame = {
        data: {
          status: 1,
          format: 'audio/L16;rate=16000',
          encoding: 'raw',
          audio: audioBuffer.slice(offset, offset + frameSize).toString('base64'),
        },
      };

      ws.send(JSON.stringify(frame));
      offset += frameSize;
    }, 40); // 每 40ms 发送一帧
  }

  /**
   * 解析识别结果
   */
  private parseResult(result: any): string {
    if (!result || !result.ws) {
      return '';
    }

    let text = '';
    for (const ws of result.ws) {
      if (ws.cw) {
        for (const cw of ws.cw) {
          if (cw.w) {
            text += cw.w;
          }
        }
      }
    }

    return text;
  }

  /**
   * 生成鉴权 URL
   */
  private generateAuthUrl(): string {
    const url = new URL(this.apiUrl);
    const host = url.host;
    const path = url.pathname;
    const date = new Date().toUTCString();

    // 生成签名原始字符串
    const signatureOrigin = `host: ${host}\ndate: ${date}\nGET ${path} HTTP/1.1`;

    // 使用 HMAC-SHA256 算法生成签名
    const signature = crypto
      .createHmac('sha256', this.apiSecret)
      .update(signatureOrigin)
      .digest('base64');

    // 生成 authorization 原始字符串
    const authorizationOrigin = `api_key="${this.apiKey}", algorithm="hmac-sha256", headers="host date request-line", signature="${signature}"`;

    // Base64 编码
    const authorization = Buffer.from(authorizationOrigin).toString('base64');

    // 拼接鉴权 URL
    return `${this.apiUrl}?authorization=${encodeURIComponent(authorization)}&date=${encodeURIComponent(date)}&host=${encodeURIComponent(host)}`;
  }

  /**
   * 获取模拟结果（用于测试或降级）
   */
  private getMockResult(): string {
    const mockResults = [
      '这是一段测试语音，用于验证语音识别功能是否正常工作。',
      '今天天气真好，适合出去散散步，呼吸新鲜空气。',
      '我想和家人分享一些有趣的往事和回忆。',
      '刚才录制的这段语音内容已经成功转换成了文字。',
    ];

    return mockResults[Math.floor(Math.random() * mockResults.length)];
  }
}
