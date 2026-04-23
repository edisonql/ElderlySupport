import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type GroupPostDocument = GroupPost & Document;

/**
 * 小组动态 Schema
 * 存储在 MongoDB 中
 */
@Schema({ collection: 'group_posts', timestamps: true })
export class GroupPost {
  @Prop({ required: true, index: true })
  groupId: string;

  @Prop({ required: true, index: true })
  userId: string;

  @Prop({ required: true })
  content: string;

  @Prop({ type: [String], default: [] })
  images: string[];

  @Prop({ type: Object })
  video?: {
    url: string;
    cover?: string;
    duration?: number;
  };

  @Prop({ type: [String], default: [] })
  topics: string[];

  @Prop({ default: 0 })
  viewCount: number;

  @Prop({ default: 0 })
  likeCount: number;

  @Prop({ default: 0 })
  commentCount: number;

  @Prop({ default: 1 })
  status: number; // 0已删除, 1正常, 2被举报
}

export const GroupPostSchema = SchemaFactory.createForClass(GroupPost);

GroupPostSchema.index({ groupId: 1, createdAt: -1 });
GroupPostSchema.index({ userId: 1 });
