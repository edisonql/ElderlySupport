import { IsNotEmpty, IsString, IsOptional, MaxLength } from 'class-validator';

/**
 * 发表动态评论 DTO
 */
export class CreateMomentCommentDto {
  @IsNotEmpty({ message: '评论内容不能为空' })
  @IsString()
  @MaxLength(500, { message: '评论内容不能超过500个字符' })
  content: string;

  @IsOptional()
  @IsString()
  parentId?: string;
}