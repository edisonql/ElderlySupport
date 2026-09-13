import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const WebSocket = require('ws');

/**
 * 讯飞星火AI服务
 * 集成讯飞星火认知大模型API
 * 文档: https://www.xfyun.cn/doc/spark/Web.html
 */
@Injectable()
export class SparkService {
  private readonly logger = new Logger(SparkService.name);
  private readonly appId: string;
  private readonly apiKey: string;
  private readonly apiSecret: string;
  private readonly apiUrl: string;
  private readonly enableMock: boolean;

  constructor(private configService: ConfigService) {
    this.appId = this.configService.get<string>('SPARK_APP_ID') || '';
    this.apiKey = this.configService.get<string>('SPARK_API_KEY') || '';
    this.apiSecret = this.configService.get<string>('SPARK_API_SECRET') || '';
    this.apiUrl = 'wss://spark-api.xf-yun.com/v3.5/chat'; // 星火3.5模型
    this.enableMock = this.configService.get<string>('ENABLE_MOCK_AI') === 'true';
  }

  /**
   * 发送聊天消息
   * @param messages 对话历史
   * @returns AI回复内容
   */
  async chat(messages: Array<{ role: string; content: string }>): Promise<string> {
    try {
      const env = this.configService.get<string>('NODE_ENV');
      if (this.enableMock && env === 'development') {
        this.logger.log('[显式模拟模式] AI对话');
        const userMessage = messages[messages.length - 1]?.content || '';
        return this.generateMockResponse(userMessage);
      }

      if (!this.appId || !this.apiKey || !this.apiSecret) {
        throw new ServiceUnavailableException('AI服务未配置');
      }

      const result = await this.callSparkAPI(messages);
      if (!result) {
        throw new ServiceUnavailableException('AI服务未返回内容');
      }

      this.logger.log(`AI对话成功，回复长度: ${result.length}`);
      return result;
    } catch (error) {
      this.logger.error(`AI对话异常: ${error instanceof Error ? error.message : String(error)}`);
      if (error instanceof ServiceUnavailableException) {
        throw error;
      }
      throw new ServiceUnavailableException('AI服务暂时不可用，请稍后重试');
    }
  }

  /**
   * 调用讯飞星火API（WebSocket方式）
   * 实际项目中需要实现WebSocket连接和协议
   */
  private async callSparkAPI(messages: Array<{ role: string; content: string }>): Promise<string> {
    return new Promise((resolve, reject) => {
      let settled = false;
      const ws = new WebSocket(this.generateAuthUrl());
      const timeout = setTimeout(() => {
        ws.close();
        finish(new ServiceUnavailableException('AI服务请求超时'));
      }, 30000);

      const finish = (error?: Error, result?: string) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
          ws.close();
        }
        error ? reject(error) : resolve(result || '');
      };

      ws.on('open', () => {
        ws.send(JSON.stringify({
          header: { app_id: this.appId, uid: `elderly-${Date.now()}` },
          parameter: {
            chat: { domain: 'generalv3.5', temperature: 0.5, max_tokens: 2048 },
          },
          payload: {
            message: {
              text: messages.map((message) => ({
                role: message.role === 'assistant' ? 'assistant' : message.role === 'system' ? 'system' : 'user',
                content: message.content,
              })),
            },
          },
        }));
      });

      let result = '';
      ws.on('message', (data: Buffer) => {
        try {
          const response = JSON.parse(data.toString());
          if (response.header?.code !== 0) {
            finish(new ServiceUnavailableException(response.header?.message || '讯飞星火请求失败'));
            return;
          }
          const text = response.payload?.choices?.text;
          if (Array.isArray(text)) {
            result += text.map((item) => item.content || '').join('');
          }
          if (response.payload?.choices?.status === 2 || response.header?.status === 2) {
            finish(undefined, result);
          }
        } catch {
          finish(new ServiceUnavailableException('AI服务响应解析失败'));
        }
      });
      ws.on('error', () => finish(new ServiceUnavailableException('AI服务连接失败')));
      ws.on('close', () => {
        if (!settled) finish(undefined, result);
      });
    });
  }

  /**
   * 生成鉴权URL（讯飞API要求）
   */
  private generateAuthUrl(): string {
    // TODO: 实现鉴权URL生成逻辑
    // 参考: https://www.xfyun.cn/doc/spark/Web.html#_1-接口说明
    
    const host = 'spark-api.xf-yun.com';
    const path = '/v3.5/chat';
    const date = new Date().toUTCString();
    
    // 生成签名
    const signatureOrigin = `host: ${host}\ndate: ${date}\nGET ${path} HTTP/1.1`;
    const signature = crypto
      .createHmac('sha256', this.apiSecret)
      .update(signatureOrigin)
      .digest('base64');
    
    const authorizationOrigin = `api_key="${this.apiKey}", algorithm="hmac-sha256", headers="host date request-line", signature="${signature}"`;
    const authorization = Buffer.from(authorizationOrigin).toString('base64');
    
    return `${this.apiUrl}?authorization=${authorization}&date=${encodeURIComponent(date)}&host=${host}`;
  }

  /**
   * 生成模拟响应（用于开发测试）
   */
  private generateMockResponse(userMessage: string): string {
    const responses = [
      `我理解您说的"${userMessage}"。作为您的AI伴侣，我很愿意和您聊天。`,
      `这是一个很有趣的话题！关于"${userMessage}"，我可以和您分享一些想法...`,
      `谢谢您的分享。听您讲这些很开心，请继续和我聊天吧。`,
      `我明白了。您提到的"${userMessage}"确实很重要，让我们继续深入讨论。`,
    ];
    
    return responses[Math.floor(Math.random() * responses.length)];
  }
}

