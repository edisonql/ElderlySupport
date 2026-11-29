import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type UserMemoryDocument = UserMemory & Document;

/**
 * 用户记忆 Schema
 * 存储AI陪伴场景下的长期记忆：
 * - summary: 最近一段对话的滚动摘要（情节记忆）
 * - facts: 从对话中提取的结构化事实（画像记忆）
 */
@Schema({ collection: 'ai_user_memory', timestamps: true })
export class UserMemory {
  @Prop({ required: true, unique: true, index: true })
  userId: string; // 用户ID（一个用户一份记忆）

  @Prop({ default: '' })
  summary: string; // 历史对话滚动摘要

  @Prop({ type: Array, default: [] })
  facts: {
    key: string; // 事实类别: family/hobby/health/habit/event/preference
    content: string; // 事实内容，如 "孙子叫小宇，下周中考"
    updatedAt: Date; // 提取时间
  }[];
}

export const UserMemorySchema = SchemaFactory.createForClass(UserMemory);
