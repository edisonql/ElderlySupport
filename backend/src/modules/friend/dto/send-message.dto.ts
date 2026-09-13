import { IsNotEmpty, IsString, IsOptional, IsIn, MaxLength } from 'class-validator';

/**
 * 发送私信 DTO
 */
export class SendMessageDto {
  @IsNotEmpty({ message: '消息内容不能为空' })
  @IsString()
  @MaxLength(2000, { message: '消息内容不能超过2000个字符' })
  content: string;

  @IsOptional()
  @IsIn([0, 1, 2], { message: '消息类型不合法' })
  messageType?: number;
}