import { IsNotEmpty, IsString, Matches } from 'class-validator';

/**
 * 语音转文字 DTO
 */
export class VoiceToTextDto {
  @IsNotEmpty({ message: '语音URL不能为空' })
  @IsString({ message: '语音URL必须是字符串' })
  @Matches(/^https?:\/\/.+/, { message: '语音URL格式不正确，必须以 http:// 或 https:// 开头' })
  voiceUrl: string;
}
