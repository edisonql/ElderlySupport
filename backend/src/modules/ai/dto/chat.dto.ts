import { IsNotEmpty, IsString, IsOptional, MaxLength } from 'class-validator';

export class ChatDto {
  @IsNotEmpty({ message: '消息内容不能为空' })
  @IsString()
  @MaxLength(1000, { message: '消息长度不能超过1000个字符' })
  message: string;

  @IsOptional()
  @IsString()
  conversationId?: string; // 对话ID（可选，用于继续对话）
}

