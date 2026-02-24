import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type CommentDocument = Comment & Document;

/**
 * 故事评论 Schema
 * 存储在 MongoDB 中
 */
@Schema({ collection: 'story_comments', timestamps: true })
export class Comment {
  @Prop({ required: true, index: true })
  storyId: string; // 故事ID

  @Prop({ required: true, index: true })
  userId: string; // 评论用户ID

  @Prop()
  parentId?: string; // 父评论ID（回复功能）

  @Prop({ required: true })
  content: string; // 评论内容

  @Prop({ type: [String], default: [] })
  images: string[]; // 图片URL列表

  @Prop({ default: 0 })
  likeCount: number; // 点赞数

  @Prop({ default: 1 })
  status: number; // 状态: 1正常,2已删除

  @Prop()
  deletedAt?: Date; // 删除时间
}

export const CommentSchema = SchemaFactory.createForClass(Comment);

// 创建索引
CommentSchema.index({ storyId: 1, status: 1, createdAt: -1 });
CommentSchema.index({ userId: 1 });

