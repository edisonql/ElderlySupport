import { IsNotEmpty, IsString, IsOptional, IsNumber, IsDateString, MaxLength, IsIn } from 'class-validator';

export class CreateHealthRecordDto {
  @IsNotEmpty({ message: '记录类型不能为空' })
  @IsNumber()
  type: number; // 1血压,2血糖,3心率,4体温,5体重,6其他

  @IsOptional()
  @IsNumber()
  systolic?: number; // 收缩压

  @IsOptional()
  @IsNumber()
  diastolic?: number; // 舒张压

  @IsOptional()
  @IsNumber()
  bloodSugar?: number; // 血糖值

  @IsOptional()
  @IsNumber()
  heartRate?: number; // 心率

  @IsOptional()
  @IsNumber()
  temperature?: number; // 体温

  @IsOptional()
  @IsNumber()
  weight?: number; // 体重

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string; // 备注

  @IsNotEmpty({ message: '测量时间不能为空' })
  @IsDateString()
  measuredAt: string; // 测量时间
}

