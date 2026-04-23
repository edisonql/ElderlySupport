import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type GroupPostCommentDocument = GroupPostComment & Document;

/**
 * 小组动态评论 Schema
 * 存储在 MongoDB 中
 */
@Schema({ collection: 'group_post_comments', timestamps: true })
export class GroupPostComment {
  @Prop({ required: true, index: true })
  postId: string;

  @Prop({ required: true, index: true })
  userId: string;

  @Prop()
  parentId?: string;

  @Prop({ required: true })
  content: string;

  @Prop({ type: [String], default: [] })
  images: string[];

  @Prop({ default: 0 })
  likeCount: number;

  @Prop({ default: 1 })
  status: number;
}

export const GroupPostCommentSchema =
  SchemaFactory.createForClass(GroupPostComment);

GroupPostCommentSchema.index({ postId: 1, status: 1, createdAt: -1 });
GroupPostCommentSchema.index({ userId: 1 });
