import { IsNotEmpty, IsString, IsOptional, IsArray, MaxLength } from 'class-validator';

/**
 * 创建小组动态 DTO
 */
export class CreateGroupPostDto {
  @IsNotEmpty({ message: '内容不能为空' })
  @IsString()
  @MaxLength(2000, { message: '内容不能超过2000个字符' })
  content: string;

  @IsOptional()
  @IsArray()
  images?: string[];

  @IsOptional()
  video?: {
    url: string;
    cover?: string;
    duration?: number;
  };

  @IsOptional()
  @IsArray()
  topics?: string[];
}
