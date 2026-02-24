import { IsNotEmpty, IsIn } from 'class-validator';

export class GetUploadTokenDto {
  @IsNotEmpty({ message: '文件类型不能为空' })
  @IsIn(['image', 'audio', 'video'], { message: '文件类型必须是 image、audio 或 video' })
  fileType: 'image' | 'audio' | 'video';
}

