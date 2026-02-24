import { IsNotEmpty, IsNumber, IsOptional, IsString, IsDateString, MaxLength } from 'class-validator';

export class CreateMedicineRecordDto {
  @IsNotEmpty({ message: '药品ID不能为空' })
  @IsNumber()
  medicineId: number;

  @IsOptional()
  @IsDateString()
  plannedTime?: string;

  @IsOptional()
  @IsDateString()
  actualTime?: string;

  @IsOptional()
  @IsNumber()
  status?: number; // 0未服用, 1已服用, 2已跳过

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string; // 备注
}

