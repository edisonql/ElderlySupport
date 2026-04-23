import { IsOptional, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * 查询小组动态 DTO
 */
export class QueryGroupPostDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number;
}
