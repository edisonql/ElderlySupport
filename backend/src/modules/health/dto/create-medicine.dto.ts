import { IsNotEmpty, IsString, IsOptional, IsNumber, MaxLength } from 'class-validator';

export class CreateMedicineDto {
  @IsNotEmpty({ message: '药品名称不能为空' })
  @IsString()
  @MaxLength(100)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  specification?: string; // 规格

  @IsOptional()
  @IsString()
  @MaxLength(100)
  manufacturer?: string; // 生产厂家

  @IsNotEmpty({ message: '用法用量不能为空' })
  @IsString()
  @MaxLength(200)
  dosage: string;

  @IsNotEmpty({ message: '服药频率不能为空' })
  @IsString()
  @MaxLength(100)
  frequency: string; // 如: "每日3次"

  @IsOptional()
  @IsString()
  @MaxLength(100)
  timing?: string; // 服药时间: 如 "饭前/饭后"

  @IsOptional()
  @IsString()
  indication?: string; // 适应症

  @IsOptional()
  @IsString()
  sideEffects?: string; // 副作用

  @IsOptional()
  @IsNumber()
  stock?: number; // 库存数量

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string; // 备注
}

