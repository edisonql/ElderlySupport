import { IsString, IsOptional, IsInt, Min, Max, IsArray, MaxLength, MinLength, IsNotEmpty } from 'class-validator';

export class PolishStoryDto {
  @IsString()
  @IsNotEmpty({ message: '原始内容不能为空' })
  @MaxLength(10000, { message: '内容长度不能超过10000字' })
  content: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  title?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  style?: number; // 润色风格: 1朴实,2文学,3抒情,4口述,5精简
}

export class GenerateAutobiographyDto {
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @MinLength(1, { each: true, message: '故事ID不能为空' })
  storyIds?: string[]; // 指定故事ID列表，不指定则自动选最近20个

  @IsOptional()
  @IsString()
  @MaxLength(50)
  title?: string; // 自传标题

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(4)
  voiceStyle?: number; // 朗读风格: 1女声,2男声,3童声

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(3)
  privacy?: number; // 1公开,2仅家人,3私密
}

export class GenerateVideoDto {
  @IsString()
  @IsNotEmpty()
  autobiographyId: string;

  @IsOptional()
  @IsString()
  avatarImageUrl?: string; // 自定义形象URL，不填则生成仿真形象

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(4)
  voiceStyle?: number; // 朗读风格
}

export class QueryAutobiographyDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(2)
  status?: number; // 0草稿,1已发布,2已删除
}
