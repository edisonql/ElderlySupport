import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { UserMemory, UserMemoryDocument } from '../schemas/user-memory.schema';
import { SparkService } from './spark.service';

/** 单个对话携带的最多消息数（超出部分由摘要承担） */
const RECENT_MESSAGE_LIMIT = 10;
/** 触发记忆提取的最少用户消息数 */
const MEMORY_EXTRACT_THRESHOLD = 6;

const FACT_KEYS = ['family', 'hobby', 'health', 'habit', 'event', 'preference'] as const;

/**
 * 用户记忆服务
 * 方案1：会话摘要（滚动摘要，随对话更新）
 * 方案2：记忆提取（结构化事实画像）
 * 两者均复用星火对话接口，不引入新基础设施
 */
@Injectable()
export class MemoryService {
  private readonly logger = new Logger(MemoryService.name);

  constructor(
    @InjectModel(UserMemory.name)
    private memoryModel: Model<UserMemoryDocument>,
    private sparkService: SparkService,
  ) {}

  /**
   * 组装带记忆的系统提示词 + 最近消息
   * 在 chat() 调用大模型前使用
   */
  async buildContext(userId: string, personaPrompt: string) {
    const memory = await this.memoryModel.findOne({ userId }).lean().exec();

    const memoryParts: string[] = [];
    if (memory?.summary) {
      memoryParts.push(`【之前聊过的内容】\n${memory.summary}`);
    }
    if (memory?.facts?.length) {
      const factLines = memory.facts.map((f) => `- ${f.content}`).join('\n');
      memoryParts.push(`【我记得的关于您的事】\n${factLines}`);
    }

    const systemPrompt = memoryParts.length
      ? `${personaPrompt}\n\n以下是你关于这位老人的长期记忆，回答时自然地运用，不要机械罗列：\n${memoryParts.join('\n\n')}`
      : personaPrompt;

    return { systemPrompt };
  }

  /**
   * 对话结束后异步更新记忆（摘要 + 事实提取）
   * 应以 fire-and-forget 方式调用，不阻塞聊天主链路
   */
  async updateMemoryAfterChat(userId: string, latestExchange: { user: string; assistant: string }) {
    try {
      const memory = await this.memoryModel.findOneAndUpdate(
        { userId },
        { $setOnInsert: { userId, summary: '', facts: [] } },
        { upsert: true, new: true },
      );

      // 摘要更新：旧摘要 + 最新一轮 → 新摘要（滚动式）
      await this.updateSummary(memory, latestExchange);
      // 事实提取：只从最新一轮提取，避免重复处理全量历史
      await this.extractFacts(memory, latestExchange);
    } catch (error) {
      // 记忆更新失败不影响聊天主流程
      this.logger.error(`更新用户记忆失败: ${error.message}`);
    }
  }

  /**
   * 滚动摘要：控制在一轮对话消耗一次调用，token 随对话轮数恒定
   */
  private async updateSummary(
    memory: UserMemoryDocument,
    latestExchange: { user: string; assistant: string },
  ) {
    const prompt = memory.summary
      ? `以下是你之前记住的一段对话摘要，以及刚刚新发生的对话。请把新对话合并进摘要，保留对老人重要的信息（家人、健康、经历、约定），去掉琐碎寒暄，300字以内，直接输出摘要本身：\n\n【旧摘要】\n${memory.summary}\n\n【新对话】\n老人：${latestExchange.user}\nAI：${latestExchange.assistant}`
      : `请用300字以内摘要这段对话，保留对老人重要的信息（家人、健康、经历、约定），去掉琐碎寒暄，直接输出摘要本身：\n\n老人：${latestExchange.user}\nAI：${latestExchange.assistant}`;

    memory.summary = await this.sparkService.chat([{ role: 'user', content: prompt }]);
    await memory.save();
  }

  /**
   * 事实提取：让模型输出 JSON 数组，解析后按 key 去重合并
   */
  private async extractFacts(
    memory: UserMemoryDocument,
    latestExchange: { user: string; assistant: string },
  ) {
    const existing = (memory.facts || []).map((f) => f.content).join('\n');
    const prompt = `从这段对话中提取关于老人的长期事实（家人关系、爱好、健康状况、生活习惯、重要事件、偏好）。已有的事实列表如下，如果新对话补充或更新了已有事实，输出更新后的完整表述；完全无关则输出空数组 []。只输出JSON数组，格式：[{"key":"family|hobby|health|habit|event|preference","content":"..."}]\n\n【已有事实】\n${existing || '（无）'}\n\n【最新对话】\n老人：${latestExchange.user}\nAI：${latestExchange.assistant}`;

    const reply = await this.sparkService.chat([{ role: 'user', content: prompt }]);

    const facts = this.parseFactsJson(reply);
    if (!facts.length) return;

    // 按 key 合并：同类事实以最新提取的为准
    const merged = new Map<string, string>();
    for (const f of memory.facts || []) {
      merged.set(f.key, f.content);
    }
    for (const f of facts) {
      merged.set(f.key, f.content);
    }

    memory.facts = [...merged.entries()].map(([key, content]) => ({
      key,
      content,
      updatedAt: new Date(),
    }));
    await memory.save();

    this.logger.log(`记忆提取完成，共 ${memory.facts.length} 条事实`);
  }

  /**
   * 从模型回复中解析事实JSON，容错处理 markdown 代码块包裹
   */
  private parseFactsJson(reply: string): { key: string; content: string }[] {
    try {
      const cleaned = reply.replace(/```json?|```/g, '').trim();
      const start = cleaned.indexOf('[');
      const end = cleaned.lastIndexOf(']');
      if (start === -1 || end === -1) return [];

      const parsed = JSON.parse(cleaned.slice(start, end + 1));
      if (!Array.isArray(parsed)) return [];

      return parsed
        .filter((f) => f && typeof f.content === 'string' && FACT_KEYS.includes(f.key))
        .map((f) => ({ key: f.key, content: f.content.slice(0, 100) }));
    } catch {
      return [];
    }
  }

  /** 是否达到触发记忆提取的阈值（避免寒暄式短对话浪费调用） */
  shouldExtract(messageCount: number): boolean {
    return messageCount >= MEMORY_EXTRACT_THRESHOLD;
  }

  /** 供上层组装上下文时截取最近消息使用 */
  recentMessageLimit(): number {
    return RECENT_MESSAGE_LIMIT;
  }
}
