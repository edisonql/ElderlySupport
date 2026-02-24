import { IsOptional, IsNumberString, IsString } from 'class-validator';

/**
 * 查询评论 DTO
 */
export class QueryCommentDto {
  @IsOptional()
  @IsNumberString()
  page?: number;

  @IsOptional()
  @IsNumberString()
  limit?: number;

  @IsOptional()
  @IsString()
  parentId?: string; // 父评论ID，用于查询某条评论的回复
}
