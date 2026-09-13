import { IsNotEmpty, IsString, IsOptional, IsArray, MaxLength } from 'class-validator';

/**
 * 发布动态 DTO
 */
export class CreateMomentDto {
  @IsNotEmpty({ message: '内容不能为空' })
  @IsString()
  @MaxLength(2000, { message: '内容不能超过2000个字符' })
  content: string;

  @IsOptional()
  @IsArray()
  images?: string[];
}