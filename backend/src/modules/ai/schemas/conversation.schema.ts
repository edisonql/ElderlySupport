import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ConversationDocument = Conversation & Document;

/**
 * AI对话记录 Schema
 * 存储在 MongoDB 中
 */
@Schema({ collection: 'ai_conversations', timestamps: true })
export class Conversation {
  @Prop({ required: true, index: true })
  userId: string; // 用户ID

  @Prop({ type: Array, default: [] })
  messages: {
    role: 'user' | 'assistant'; // 角色
    content: string; // 消息内容
    timestamp: Date; // 时间戳
  }[];

  @Prop({ default: 1 })
  status: number; // 状态: 1进行中,2已结束

  @Prop()
  endedAt?: Date; // 结束时间
}

export const ConversationSchema = SchemaFactory.createForClass(Conversation);

// 创建索引
ConversationSchema.index({ userId: 1, createdAt: -1 });

