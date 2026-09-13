import { IsNotEmpty, IsInt, IsOptional, IsString, IsNumber, IsDateString, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateMedicineRecordDto {
  // 前端各页面均以字符串形式传入药品ID（formatMedicine 返回 .toString()），
  // 故此处同时接受字符串数字与 number，非法值转成 NaN 后被 @IsInt 拒绝。
  @IsNotEmpty({ message: '药品ID不能为空' })
  @Type(() => Number)
  @IsInt({ message: '药品ID必须为整数' })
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

