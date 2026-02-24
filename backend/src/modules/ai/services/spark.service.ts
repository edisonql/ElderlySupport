import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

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

  constructor(private configService: ConfigService) {
    this.appId = this.configService.get<string>('SPARK_APP_ID') || '';
    this.apiKey = this.configService.get<string>('SPARK_API_KEY') || '';
    this.apiSecret = this.configService.get<string>('SPARK_API_SECRET') || '';
    this.apiUrl = 'wss://spark-api.xf-yun.com/v3.5/chat'; // 星火3.5模型
  }

  /**
   * 发送聊天消息
   * @param messages 对话历史
   * @returns AI回复内容
   */
  async chat(messages: Array<{ role: string; content: string }>): Promise<string> {
    try {
      // 在开发环境中，返回模拟数据（方便测试）
      const env = this.configService.get<string>('NODE_ENV');
      if (env === 'development' || !this.appId || !this.apiKey) {
        this.logger.log('[开发环境] 模拟AI对话');
        const userMessage = messages[messages.length - 1]?.content || '';
        return this.generateMockResponse(userMessage);
      }

      // 调用讯飞星火API
      const result = await this.callSparkAPI(messages);
      
      if (result) {
        this.logger.log(`AI对话成功，回复长度: ${result.length}`);
        return result;
      } else {
        throw new Error('AI对话失败');
      }
    } catch (error) {
      this.logger.error(`AI对话异常: ${error.message}`);
      throw new BadRequestException('AI服务暂时不可用，请稍后重试');
    }
  }

  /**
   * 调用讯飞星火API（WebSocket方式）
   * 实际项目中需要实现WebSocket连接和协议
   */
  private async callSparkAPI(messages: Array<{ role: string; content: string }>): Promise<string> {
    // TODO: 实现讯飞星火API调用
    // 1. 生成鉴权URL
    // 2. 建立WebSocket连接
    // 3. 发送消息
    // 4. 接收流式响应
    // 5. 关闭连接
    
    this.logger.warn('讯飞星火API未完全实现，返回模拟数据');
    return this.generateMockResponse(messages[messages.length - 1]?.content || '');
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

