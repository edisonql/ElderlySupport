import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type AutobiographyDocument = Autobiography & Document;

/**
 * 人生自传 Schema
 * 根据用户多个故事生成完整自传
 */
@Schema({ collection: 'autobiographies', timestamps: true })
export class Autobiography {
  @Prop({ required: true, index: true })
  userId: string;

  @Prop({ required: true })
  title: string; // 自传标题

  @Prop({ required: true, type: String })
  content: string; // 自传完整内容

  @Prop({ default: 1 })
  status: number; // 状态: 0草稿,1已发布,2已删除

  @Prop({ type: [String], default: [] })
  sourceStoryIds: string[]; // 引用的故事ID列表

  @Prop({ type: [String], default: [] })
  chapterTitles: string[]; // 章节标题列表

  @Prop({ type: Number, default: 0 })
  wordCount: number; // 字数

  @Prop()
  videoUrl?: string; // 朗读视频URL

  @Prop()
  audioUrl?: string; // 朗读音频URL

  @Prop()
  avatarUrl?: string; // 仿真形象URL

  @Prop({ default: 0 })
  voiceStyle: number; // 朗读风格: 0女声,1男声,2童声

  @Prop()
  avatarImageUrl?: string; // 自定义形象照片URL

  @Prop({ default: 0 })
  videoStatus: number; // 视频状态: 0未生成,1生成中,2已完成,3失败

  @Prop()
  videoTaskId?: string; // 视频生成任务ID

  @Prop()
  videoFailReason?: string; // 视频生成失败原因

  @Prop({ default: 1 })
  privacy: number; // 隐私: 1公开,2仅家人,3私密

  @Prop()
  deletedAt?: Date; // 删除时间
}

export const AutobiographySchema = SchemaFactory.createForClass(Autobiography);
AutobiographySchema.index({ userId: 1, status: 1, createdAt: -1 });
