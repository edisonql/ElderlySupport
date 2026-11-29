import { Injectable, NotFoundException, Logger, BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Conversation, ConversationDocument } from './schemas/conversation.schema';
import { SparkService } from './services/spark.service';
import { SpeechRecognitionService } from './services/speech-recognition.service';
import { MemoryService } from './services/memory.service';
import { ModelRouterService } from './services/model-router.service';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { ChatDto } from './dto/chat.dto';
import { VoiceToTextDto } from './dto/voice-to-text.dto';

/**
 * AI服务
 * 处理AI对话的业务逻辑
 */
@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    @InjectModel(Conversation.name) private conversationModel: Model<ConversationDocument>,
    private sparkService: SparkService,
    private speechRecognitionService: SpeechRecognitionService,
    private memoryService: MemoryService,
    private modelRouterService: ModelRouterService,
    private prismaService: PrismaService,
    private configService: ConfigService,
  ) {}

  /**
   * 发送聊天消息
   */
  async chat(userId: string, dto: ChatDto) {
    // 检查 AI 使用额度和权益
    const user = await this.prismaService.user.findUnique({
      where: { id: BigInt(userId) },
    });

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    const now = new Date();
    const isSubscribed = user.aiSubscriptionExpireAt && user.aiSubscriptionExpireAt > now;

    let needReset = false;
    let freeCount = user.aiFreeChatCount;
    const lastReset = user.aiLastResetDate;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // 如果最后一次重置时间不是今天，则重置为3次
    if (!lastReset || lastReset < today) {
      freeCount = 3;
      needReset = true;
    }

    if (!isSubscribed) {
      if (freeCount <= 0) {
        throw new BadRequestException({
          code: 'ERR_AI_QUOTA_EXCEEDED',
          message: '爷爷/奶奶，今天我的免费陪伴时间到了，让孩子帮您开通长期陪伴吧~',
        });
      }
    }

    let conversation: ConversationDocument | null;

    // 如果提供了conversationId，则继续之前的对话
    if (dto.conversationId) {
      conversation = await this.conversationModel.findById(dto.conversationId).exec();
      
      if (!conversation || conversation.userId !== userId) {
        throw new NotFoundException('对话不存在');
      }
      
      if (conversation.status !== 1) {
        throw new NotFoundException('对话已结束');
      }
    } else {
      // 创建新对话
      conversation = new this.conversationModel({
        userId,
        messages: [],
        status: 1,
      });
    }

    // 添加用户消息
    conversation.messages.push({
      role: 'user',
      content: dto.message,
      timestamp: new Date(),
    });

    // 调用AI服务获取回复：长期记忆（摘要+事实画像）+ 最近N轮消息
    const { systemPrompt } = await this.memoryService.buildContext(userId, this.getPersonaPrompt());

    const recentLimit = this.memoryService.recentMessageLimit();
    const recentMessages = conversation.messages
      .slice(-recentLimit)
      .map((msg) => ({
        role: msg.role,
        content: msg.content,
      }));

    const messages = [{ role: 'system' as const, content: systemPrompt }, ...recentMessages];

    // 路由：按情感/复杂度规则决定用轻量模型还是重量模型
    const model = this.modelRouterService.route(dto.message, conversation.messages.length);
    const aiReply = await this.sparkService.chatWithModel(messages, model);

    // 添加AI回复
    conversation.messages.push({
      role: 'assistant',
      content: aiReply,
      timestamp: new Date(),
    });

    // 保存对话
    await conversation.save();

    // 异步更新长期记忆（滚动摘要 + 事实提取），不阻塞聊天主链路
    if (this.memoryService.shouldExtract(conversation.messages.length)) {
      void this.memoryService.updateMemoryAfterChat(userId, {
        user: dto.message,
        assistant: aiReply,
      });
    }

    // 如果未订阅，则扣减免费次数（原子操作，防止并发超扣）
    if (!isSubscribed) {
      const result = await this.prismaService.user.updateMany({
        where: {
          id: BigInt(userId),
          aiFreeChatCount: { gt: 0 },
        },
        data: {
          aiFreeChatCount: { decrement: 1 },
          ...(needReset ? { aiLastResetDate: today } : {}),
        },
      });

      if (result.count === 0) {
        // 并发导致额度已被扣完，回滚对话
        conversation.status = 2;
        await conversation.save();
        throw new BadRequestException({
          code: 'ERR_AI_QUOTA_EXCEEDED',
          message: '爷爷/奶奶，今天我的免费陪伴时间到了，让孩子帮您开通长期陪伴吧~',
        });
      }
    }

    this.logger.log(`用户 ${userId} 与AI对话: ${conversation._id}`);

    return {
      conversationId: conversation._id.toString(),
      message: aiReply,
      messageCount: conversation.messages.length,
    };
  }

  /**
   * 获取对话历史
   */
  async getConversation(userId: string, conversationId: string) {
    const conversation = await this.conversationModel.findById(conversationId).exec();

    if (!conversation || conversation.userId !== userId) {
      throw new NotFoundException('对话不存在');
    }

    return {
      conversationId: conversation._id.toString(),
      messages: conversation.messages,
      status: conversation.status,
      createdAt: (conversation as any).createdAt,
      updatedAt: (conversation as any).updatedAt,
    };
  }

  /**
   * 获取用户的对话列表
   */
  async getConversations(userId: string, page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;

    const [conversations, total] = await Promise.all([
      this.conversationModel
        .find({ userId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.conversationModel.countDocuments({ userId }).exec(),
    ]);

    const list = conversations.map((conv) => ({
      conversationId: conv._id.toString(),
      messageCount: conv.messages.length,
      lastMessage: conv.messages[conv.messages.length - 1]?.content || '',
      status: conv.status,
      createdAt: (conv as any).createdAt,
      updatedAt: (conv as any).updatedAt,
    }));

    return {
      list,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * AI陪伴人设提示词
   * 可通过 AI_PERSONA_PROMPT 环境变量按产品形态定制，未配置时使用默认人设
   */
  private getPersonaPrompt(): string {
    return (
      this.configService.get<string>('AI_PERSONA_PROMPT') ||
      '你是一位温暖耐心的AI陪伴助手，服务对象是老年人。用亲切口语化的中文交流，语速平缓，多关怀对方的身体和情绪，避免专业术语。'
    );
  }

  /**
   * 结束对话
   */
  async endConversation(userId: string, conversationId: string) {
    const conversation = await this.conversationModel.findById(conversationId).exec();

    if (!conversation || conversation.userId !== userId) {
      throw new NotFoundException('对话不存在');
    }

    conversation.status = 2;
    conversation.endedAt = new Date();
    await conversation.save();

    this.logger.log(`用户 ${userId} 结束对话: ${conversationId}`);

    return { message: '对话已结束' };
  }

  /**
   * 语音转文字
   * 使用讯飞语音识别服务
   */
  async voiceToText(userId: string, dto: VoiceToTextDto) {
    if (!dto.voiceUrl) {
      throw new BadRequestException('语音URL不能为空');
    }

    this.logger.log(`用户 ${userId} 请求语音转文字: ${dto.voiceUrl}`);

    try {
      // 调用讯飞语音识别服务
      const text = await this.speechRecognitionService.recognizeAudio(dto.voiceUrl);

      this.logger.log(`语音识别完成，识别结果长度: ${text.length}`);

      return {
        text,
        voiceUrl: dto.voiceUrl,
      };
    } catch (error) {
      this.logger.error(`语音识别失败: ${error.message}`);
      throw new BadRequestException('语音识别失败，请重试');
    }
  }
}

