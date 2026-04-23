import { IsOptional, IsString, MaxLength } from 'class-validator';

/**
 * 加入小组 DTO
 */
export class JoinGroupDto {
  @IsOptional()
  @IsString()
  @MaxLength(200, { message: '申请理由不能超过200个字符' })
  applyReason?: string;
}
