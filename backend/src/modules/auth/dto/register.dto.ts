import { IsNotEmpty, IsString, Matches, MinLength, IsOptional, IsInt, Min, Max } from 'class-validator';

export class RegisterDto {
  @IsNotEmpty({ message: '手机号不能为空' })
  @IsString()
  @Matches(/^1[3-9]\d{9}$/, { message: '手机号格式不正确' })
  phone: string;

  @IsNotEmpty({ message: '验证码不能为空' })
  @IsString()
  @MinLength(4, { message: '验证码长度不正确' })
  code: string;

  @IsNotEmpty({ message: '昵称不能为空' })
  @IsString()
  @MinLength(2, { message: '昵称至少2个字符' })
  nickname: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(2)
  gender?: number; // 0未知,1男,2女

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(4)
  role?: number; // 1老人,2家人,3服务人员,4管理员
}

