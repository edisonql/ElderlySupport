import { IsOptional, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * 查询活动列表 DTO
 */
export class QueryActivityDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  groupId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  status?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  pageSize?: number;
}
