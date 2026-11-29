import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/** 对话消息结构 */
export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/**
 * 讯飞MaaS大模型服务（新版 HTTP + APIPassword 鉴权）
 * 接口: POST https://maas-api.cn-huabei-1.xf-yun.com/v2/chat/completions
 * 鉴权: Authorization: Bearer <APIPassword>
 * 兼容 OpenAI chat/completions 格式，按次传 model 实现大小模型路由
 */
@Injectable()
export class SparkService {
  private readonly logger = new Logger(SparkService.name);
  private readonly apiPassword: string;
  private readonly apiUrl: string;
  private readonly defaultModel: string;
  private readonly heavyModel: string;
  private readonly enableMock: boolean;

  constructor(private configService: ConfigService) {
    this.apiPassword = this.configService.get<string>('SPARK_API_PASSWORD') || '';
    this.apiUrl =
      this.configService.get<string>('SPARK_API_URL') ||
      'https://maas-api.cn-huabei-1.xf-yun.com/v2/chat/completions';
    // 轻量模型：日常闲聊、记忆提取等低价值调用
    this.defaultModel = this.configService.get<string>('SPARK_LITE_MODEL') || 'spark-x2.5-1.7b';
    // 重量模型：复杂情感交互（由 ModelRouterService 路由决定）
    this.heavyModel = this.configService.get<string>('SPARK_HEAVY_MODEL') || 'spark-x2.5';
    this.enableMock = this.configService.get<string>('ENABLE_MOCK_SPARK') === 'true';
  }

  /**
   * 发送聊天消息（使用默认轻量模型）
   * @param messages 对话历史
   */
  async chat(messages: ChatMessage[]): Promise<string> {
    return this.chatWithModel(messages, this.defaultModel);
  }

  /**
   * 发送聊天消息（使用重量模型，用于复杂情感交互）
   * 由调用方（路由层）判断后使用
   */
  async chatHeavy(messages: ChatMessage[]): Promise<string> {
    return this.chatWithModel(messages, this.heavyModel);
  }

  /**
   * 指定模型发送聊天消息
   */
  async chatWithModel(messages: ChatMessage[], model: string): Promise<string> {
    try {
      const env = this.configService.get<string>('NODE_ENV');
      if (this.enableMock && env === 'development') {
        this.logger.log(`[显式模拟模式] AI对话 model=${model}`);
        const userMessage = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
        return this.generateMockResponse(userMessage);
      }

      if (!this.apiPassword) {
        throw new ServiceUnavailableException('AI服务未配置（缺少SPARK_API_PASSWORD）');
      }

      const result = await this.callChatAPI(messages, model);
      if (!result) {
        throw new ServiceUnavailableException('AI服务未返回内容');
      }

      this.logger.log(`AI对话成功 model=${model} 回复长度: ${result.length}`);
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
   * 调用讯飞MaaS HTTP接口（OpenAI兼容格式）
   */
  private async callChatAPI(messages: ChatMessage[], model: string): Promise<string> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    try {
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiPassword}`,
        },
        body: JSON.stringify({
          model,
          messages,
          stream: false,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const text = await response.text().catch(() => '');
        throw new ServiceUnavailableException(
          `AI服务请求失败(${response.status}): ${text.slice(0, 200)}`,
        );
      }

      const data = await response.json();
      // OpenAI兼容格式: { choices: [{ message: { content } }] }
      const content = data?.choices?.[0]?.message?.content;
      if (typeof content !== 'string' || !content) {
        throw new ServiceUnavailableException('AI服务响应格式异常');
      }
      return content;
    } catch (error) {
      if (error instanceof ServiceUnavailableException) throw error;
      if (error.name === 'AbortError') {
        throw new ServiceUnavailableException('AI服务请求超时');
      }
      throw new ServiceUnavailableException('AI服务连接失败');
    } finally {
      clearTimeout(timeout);
    }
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
