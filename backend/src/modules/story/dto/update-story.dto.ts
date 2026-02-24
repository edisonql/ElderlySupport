import { IsOptional, IsString, IsInt, Min, Max, IsArray, MaxLength } from 'class-validator';

export class UpdateStoryDto {
  @IsOptional()
  @IsString()
  @MaxLength(100, { message: '标题长度不能超过100个字符' })
  title?: string;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  images?: string[];

  @IsOptional()
  @IsString()
  audioUrl?: string;

  @IsOptional()
  @IsString()
  videoUrl?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(3)
  privacy?: number;
}

