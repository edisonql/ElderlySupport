import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type LikeDocument = Like & Document;

/**
 * 点赞记录 Schema
 * 存储在 MongoDB 中
 */
@Schema({ collection: 'story_likes', timestamps: true })
export class Like {
  @Prop({ required: true, index: true })
  userId: string; // 点赞用户ID

  @Prop({ required: true, index: true })
  targetId: string; // 目标ID（故事ID或评论ID）

  @Prop({ required: true, default: 'story' })
  targetType: string; // 目标类型: 'story', 'comment'

  @Prop({ default: 1 })
  status: number; // 状态: 1已点赞, 0已取消
}

export const LikeSchema = SchemaFactory.createForClass(Like);

// 联合唯一索引
LikeSchema.index({ userId: 1, targetId: 1, targetType: 1 }, { unique: true });
LikeSchema.index({ targetId: 1, targetType: 1, status: 1 });