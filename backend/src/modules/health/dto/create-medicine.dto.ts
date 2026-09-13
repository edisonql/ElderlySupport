import { IsNotEmpty, IsString, IsOptional, IsArray, IsDateString, MaxLength } from 'class-validator';

/**
 * 添加药品 DTO，字段与 Prisma Medicine 模型保持一致。
 */
export class CreateMedicineDto {
  @IsNotEmpty({ message: '药品名称不能为空' })
  @IsString()
  @MaxLength(100)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  dosage?: string; // 用量，如 "每次1片"

  @IsOptional()
  @IsString()
  @MaxLength(50)
  frequency?: string; // 服药频率，如 "每日3次"

  @IsOptional()
  @IsString()
  @MaxLength(100)
  usage?: string; // 用法，如 "饭后服用"

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  reminderTimes?: string[]; // 提醒时间，如 ["08:00", "20:00"]

  @IsOptional()
  @IsDateString()
  startDate?: string; // 开始日期 YYYY-MM-DD

  @IsOptional()
  @IsDateString()
  endDate?: string; // 结束日期 YYYY-MM-DD

  @IsOptional()
  @IsString()
  @MaxLength(500)
  image?: string; // 药品图片 URL

  @IsOptional()
  @IsString()
  note?: string; // 备注
}