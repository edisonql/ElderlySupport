import {
  Controller,
  Post,
  Delete,
  Body,
  Query,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UploadService } from './upload.service';
import { GetUploadTokenDto } from './dto/get-upload-token.dto';

/**
 * 文件上传控制器
 */
@Controller('upload')
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  // 图片最大10MB
  private readonly IMAGE_MAX_SIZE = 10 * 1024 * 1024;
  // 音频最大50MB
  private readonly AUDIO_MAX_SIZE = 50 * 1024 * 1024;
  // 视频最大200MB
  private readonly VIDEO_MAX_SIZE = 200 * 1024 * 1024;

  /**
   * 获取上传凭证
   * POST /api/v1/upload/token
   */
  @Post('token')
  @HttpCode(HttpStatus.OK)
  async getUploadToken(@Body() dto: GetUploadTokenDto) {
    const result = await this.uploadService.getUploadToken(dto.fileType);
    return {
      message: '获取成功',
      data: result,
    };
  }

  /**
   * 上传图片
   * POST /api/v1/upload/image
   */
  @Post('image')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor('file'))
  async uploadImage(@UploadedFile() file: any) {
    if (!file) {
      throw new BadRequestException('请选择要上传的图片');
    }

    // 验证文件类型
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!this.uploadService.validateFileType(file.mimetype, allowedTypes)) {
      throw new BadRequestException('只支持 JPG、PNG、GIF、WEBP 格式的图片');
    }

    // 验证文件大小
    if (!this.uploadService.validateFileSize(file.size, this.IMAGE_MAX_SIZE)) {
      throw new BadRequestException('图片大小不能超过10MB');
    }

    const url = await this.uploadService.uploadFile(
      file.buffer,
      file.originalname,
      'image',
    );

    return {
      message: '上传成功',
      data: {
        url,
        filename: file.originalname,
        size: file.size,
        mimetype: file.mimetype,
      },
    };
  }

  /**
   * 上传音频
   * POST /api/v1/upload/audio
   */
  @Post('audio')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor('file'))
  async uploadAudio(@UploadedFile() file: any) {
    if (!file) {
      throw new BadRequestException('请选择要上传的音频');
    }

    // 验证文件类型
    const allowedTypes = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/m4a'];
    if (!this.uploadService.validateFileType(file.mimetype, allowedTypes)) {
      throw new BadRequestException('只支持 MP3、WAV、OGG、M4A 格式的音频');
    }

    // 验证文件大小
    if (!this.uploadService.validateFileSize(file.size, this.AUDIO_MAX_SIZE)) {
      throw new BadRequestException('音频大小不能超过50MB');
    }

    const url = await this.uploadService.uploadFile(
      file.buffer,
      file.originalname,
      'audio',
    );

    return {
      message: '上传成功',
      data: {
        url,
        filename: file.originalname,
        size: file.size,
        mimetype: file.mimetype,
      },
    };
  }

  /**
   * 上传语音
   * POST /api/v1/upload/voice
   */
  @Post('voice')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor('file'))
  async uploadVoice(@UploadedFile() file: any) {
    if (!file) {
      throw new BadRequestException('请选择要上传的语音');
    }

    // 验证文件类型
    const allowedTypes = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/m4a', 'audio/amr'];
    if (!this.uploadService.validateFileType(file.mimetype, allowedTypes)) {
      throw new BadRequestException('只支持 MP3、WAV、OGG、M4A、AMR 格式的语音');
    }

    // 验证文件大小
    if (!this.uploadService.validateFileSize(file.size, this.AUDIO_MAX_SIZE)) {
      throw new BadRequestException('语音大小不能超过50MB');
    }

    const url = await this.uploadService.uploadFile(
      file.buffer,
      file.originalname,
      'audio',
    );

    return {
      message: '上传成功',
      data: {
        url,
        filename: file.originalname,
        size: file.size,
        mimetype: file.mimetype,
      },
    };
  }

  /**
   * 上传视频
   * POST /api/v1/upload/video
   */
  @Post('video')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor('file'))
  async uploadVideo(@UploadedFile() file: any) {
    if (!file) {
      throw new BadRequestException('请选择要上传的视频');
    }

    // 验证文件类型
    const allowedTypes = ['video/mp4', 'video/mpeg', 'video/quicktime', 'video/x-msvideo'];
    if (!this.uploadService.validateFileType(file.mimetype, allowedTypes)) {
      throw new BadRequestException('只支持 MP4、MOV、AVI 格式的视频');
    }

    // 验证文件大小
    if (!this.uploadService.validateFileSize(file.size, this.VIDEO_MAX_SIZE)) {
      throw new BadRequestException('视频大小不能超过200MB');
    }

    const url = await this.uploadService.uploadFile(
      file.buffer,
      file.originalname,
      'video',
    );

    return {
      message: '上传成功',
      data: {
        url,
        filename: file.originalname,
        size: file.size,
        mimetype: file.mimetype,
      },
    };
  }

  /**
   * 删除文件
   * DELETE /api/v1/upload/file
   */
  @Delete('file')
  @HttpCode(HttpStatus.OK)
  async deleteFile(@Query('url') url: string) {
    if (!url) {
      throw new BadRequestException('请提供文件URL');
    }
    await this.uploadService.deleteFile(url);
    return {
      message: '删除成功',
    };
  }
}

