import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ChatMessage } from './spark.service';

/** 情感信号词：命中即路由至重量模型 */
const EMOTION_KEYWORDS = [
  // 情绪低落
  '难受', '难过', '伤心', '孤独', '寂寞', '害怕', '担心', '焦虑', '烦躁', '委屈',
  '睡不着', '失眠', '想哭', '心里不舒服', '闷得慌', '没意思', '没盼头',
  // 健康与重大事件
  '生病', '住院', '去世', '走了', '病重', '检查结果', '吃药不管用', '摔了', '摔倒',
  // 家庭情感
  '想孩子', '想老伴', '老伴', '儿女不管', '没人陪', '没人管', '一个人在家',
];

/** 深夜时段（情绪脆弱期，宁可用好模型） */
const NIGHT_START_HOUR = 22;
const NIGHT_END_HOUR = 6;
/** 长文本阈值：超过视为倾诉/经历讲述 */
const LONG_INPUT_THRESHOLD = 100;

/**
 * 模型路由服务
 * 零成本规则路由：简单对话 → 轻量模型(X2.5-1.7B)，情感/复杂场景 → 重量模型(X2.5)
 * 路由决策打日志，便于上线后统计真实分布并校准规则
 */
@Injectable()
export class ModelRouterService {
  private readonly logger = new Logger(ModelRouterService.name);

  constructor(private configService: ConfigService) {}

  /**
   * 路由决策：返回应使用的模型名
   * 规则按优先级判断，命中任一 → 重量模型，否则 → 轻量模型
   */
  route(message: string, conversationTurns: number): string {
    const liteModel = this.configService.get<string>('SPARK_LITE_MODEL') || 'spark-x2.5-1.7b';
    const heavyModel = this.configService.get<string>('SPARK_HEAVY_MODEL') || 'spark-x2.5';

    const useHeavy = this.isComplex(message, conversationTurns);
    const model = useHeavy ? heavyModel : liteModel;

    this.logger.log(
      `模型路由: model=${model} reason=${this.lastReason} turns=${conversationTurns} len=${message.length}`,
    );
    return model;
  }

  /** 最近一次路由的原因（供日志与后续统计） */
  private lastReason = 'default';

  /**
   * 复杂度判断（启发式规则）
   */
  private isComplex(message: string, conversationTurns: number): boolean {
    // 1. 情感信号词
    const hitKeyword = EMOTION_KEYWORDS.find((kw) => message.includes(kw));
    if (hitKeyword) {
      this.lastReason = `emotion:${hitKeyword}`;
      return true;
    }

    // 2. 长文本输入：大概率在倾诉经历/情绪
    if (message.length > LONG_INPUT_THRESHOLD) {
      this.lastReason = 'long_input';
      return true;
    }

    // 3. 深夜时段：情绪脆弱期
    const hour = new Date().getHours();
    if (hour >= NIGHT_START_HOUR || hour < NIGHT_END_HOUR) {
      this.lastReason = 'night_hours';
      return true;
    }

    // 4. 深度对话：多轮连续交流（用户在持续倾诉某事）
    if (conversationTurns >= 6) {
      this.lastReason = 'deep_conversation';
      return true;
    }

    this.lastReason = 'simple_chat';
    return false;
  }
}
