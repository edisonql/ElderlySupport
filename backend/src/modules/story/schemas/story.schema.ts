import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type StoryDocument = Story & Document;

/**
 * 人生故事 Schema
 * 存储在 MongoDB 中
 */
@Schema({ collection: 'stories', timestamps: true })
export class Story {
  @Prop({ required: true, index: true })
  userId: string; // 用户ID

  @Prop({ required: true })
  title: string; // 标题

  @Prop({ required: true, type: String })
  content: string; // 内容

  @Prop({ default: 1 })
  type: number; // 类型: 1文字,2语音转文字,3图片,4视频

  @Prop({ type: [String], default: [] })
  images: string[]; // 图片URL列表

  @Prop()
  audioUrl?: string; // 语音URL

  @Prop()
  voiceUrl?: string; // 语音URL(前端使用)

  @Prop()
  voiceDuration?: number; // 语音时长(秒)

  @Prop()
  videoUrl?: string; // 视频URL

  @Prop({ type: [String], default: [] })
  tags: string[]; // 标签

  @Prop({ default: 0 })
  viewCount: number; // 浏览次数

  @Prop({ default: 0 })
  likeCount: number; // 点赞数

  @Prop({ default: 0 })
  commentCount: number; // 评论数

  @Prop({ default: 1 })
  privacy: number; // 隐私设置: 1公开,2仅家人,3私密

  @Prop({ default: 1 })
  status: number; // 状态: 0草稿,1已发布,2已删除

  @Prop()
  publishedAt?: Date; // 发布时间

  @Prop()
  deletedAt?: Date; // 删除时间
}

export const StorySchema = SchemaFactory.createForClass(Story);

// 创建索引
StorySchema.index({ userId: 1, status: 1, publishedAt: -1 });
StorySchema.index({ tags: 1 });

