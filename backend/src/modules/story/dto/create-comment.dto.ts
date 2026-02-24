import { IsNotEmpty, IsString, IsOptional, IsArray, MaxLength } from 'class-validator';

/**
 * 创建评论 DTO
 */
export class CreateCommentDto {
  @IsNotEmpty({ message: '评论内容不能为空' })
  @IsString()
  @MaxLength(500, { message: '评论内容不能超过500个字符' })
  content: string;

  @IsOptional()
  @IsString()
  parentId?: string; // 父评论ID，用于回复功能

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  images?: string[]; // 图片URL列表
}
