import { IsNotEmpty, IsString, IsOptional, IsInt, Min, Max, IsArray, MaxLength } from 'class-validator';

export class CreateStoryDto {
  @IsNotEmpty({ message: '标题不能为空' })
  @IsString()
  @MaxLength(100, { message: '标题长度不能超过100个字符' })
  title: string;

  @IsNotEmpty({ message: '内容不能为空' })
  @IsString()
  content: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(4)
  type?: number; // 类型: 1文字,2语音转文字,3图片,4视频

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  images?: string[]; // 图片URL列表

  @IsOptional()
  @IsString()
  audioUrl?: string; // 语音URL

  @IsOptional()
  @IsString()
  voiceUrl?: string; // 语音URL(前端使用)

  @IsOptional()
  @IsInt()
  voiceDuration?: number; // 语音时长(秒)

  @IsOptional()
  @IsString()
  videoUrl?: string; // 视频URL

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[]; // 标签

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(3)
  privacy?: number; // 隐私设置: 1公开,2仅家人,3私密
}

