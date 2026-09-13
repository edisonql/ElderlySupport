import { IsNotEmpty, IsString, IsOptional, MaxLength } from 'class-validator';

/**
 * 发送好友申请 DTO
 */
export class SendFriendRequestDto {
  @IsNotEmpty({ message: '对方用户ID不能为空' })
  @IsString()
  friendId: string;

  @IsOptional()
  @IsString()
  @MaxLength(200, { message: '申请附言不能超过200个字符' })
  applyMessage?: string;
}