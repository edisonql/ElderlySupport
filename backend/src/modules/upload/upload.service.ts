import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
// @ts-ignore - qiniu 包缺少类型定义
import * as qiniu from 'qiniu';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

/**
 * 文件上传服务
 * 集成七牛云对象存储服务
 */
@Injectable()
export class UploadService {
  private readonly logger = new Logger(UploadService.name);
  private readonly accessKey: string;
  private readonly secretKey: string;
  private readonly bucket: string;
  private readonly domain: string;
  private readonly mac: qiniu.auth.digest.Mac;

  constructor(private configService: ConfigService) {
    this.accessKey = this.configService.get<string>('QINIU_ACCESS_KEY') || '';
    this.secretKey = this.configService.get<string>('QINIU_SECRET_KEY') || '';
    this.bucket = this.configService.get<string>('QINIU_BUCKET') || 'elderlycare';
    this.domain = this.configService.get<string>('QINIU_DOMAIN') || '';

    if (this.accessKey && this.secretKey) {
      this.mac = new qiniu.auth.digest.Mac(this.accessKey, this.secretKey);
    }
  }

  /**
   * 获取上传凭证
   * @param fileType 文件类型：image, audio, video
   * @returns 上传凭证和文件Key
   */
  async getUploadToken(fileType: 'image' | 'audio' | 'video'): Promise<{
    token: string;
    key: string;
    domain: string;
  }> {
    // 开发环境返回模拟数据
    const env = this.configService.get<string>('NODE_ENV');
    if (env === 'development' || !this.accessKey) {
      const mockKey = this.generateFileKey(fileType);
      this.logger.log('[开发环境] 返回模拟上传凭证');
      return {
        token: 'mock_upload_token',
        key: mockKey,
        domain: 'https://mock.cdn.example.com',
      };
    }

    try {
      const key = this.generateFileKey(fileType);
      const options = {
        scope: `${this.bucket}:${key}`,
        expires: 3600, // 1小时有效期
        returnBody: JSON.stringify({
          key: '$(key)',
          hash: '$(etag)',
          size: '$(fsize)',
          mimeType: '$(mimeType)',
        }),
      };

      const putPolicy = new qiniu.rs.PutPolicy(options);
      const token = putPolicy.uploadToken(this.mac);

      return {
        token,
        key,
        domain: this.domain,
      };
    } catch (error) {
      this.logger.error(`生成上传凭证失败: ${error.message}`);
      throw new BadRequestException('获取上传凭证失败');
    }
  }

  /**
   * 上传文件到七牛云
   * @param file 文件Buffer
   * @param fileType 文件类型
   * @returns 文件URL
   */
  async uploadFile(
    file: Buffer,
    filename: string,
    fileType: 'image' | 'audio' | 'video',
  ): Promise<string> {
    // 开发环境保存到本地文件系统
    const env = this.configService.get<string>('NODE_ENV');
    if (env === 'development' || !this.accessKey) {
      return await this.saveToLocal(file, filename, fileType);
    }

    try {
      const key = this.generateFileKey(fileType, filename);
      const uploadToken = await this.getUploadToken(fileType);

      // 创建上传配置
      const config = new qiniu.conf.Config();
      // 根据需要选择区域（华东、华北、华南等）
      config.zone = qiniu.zone.Zone_z2; // 华南区

      const formUploader = new qiniu.form_up.FormUploader(config);
      const putExtra = new qiniu.form_up.PutExtra();

      return new Promise((resolve, reject) => {
        formUploader.put(
          uploadToken.token,
          key,
          file,
          putExtra,
          (err: any, body: any, info: any) => {
            if (err) {
              this.logger.error(`文件上传失败: ${err.message}`);
              reject(new BadRequestException('文件上传失败'));
            }

            if (info.statusCode === 200) {
              const url = `${this.domain}/${body.key}`;
              this.logger.log(`文件上传成功: ${url}`);
              resolve(url);
            } else {
              this.logger.error(`文件上传失败: ${info.statusCode}`);
              reject(new BadRequestException('文件上传失败'));
            }
          },
        );
      });
    } catch (error) {
      this.logger.error(`文件上传异常: ${error.message}`);
      throw new BadRequestException('文件上传失败');
    }
  }

  /**
   * 验证文件类型
   */
  validateFileType(
    mimetype: string,
    allowedTypes: string[],
  ): boolean {
    return allowedTypes.some((type) => mimetype.includes(type));
  }

  /**
   * 验证文件大小
   */
  validateFileSize(size: number, maxSize: number): boolean {
    return size <= maxSize;
  }

  /**
   * 生成文件Key
   */
  private generateFileKey(
    fileType: 'image' | 'audio' | 'video',
    filename?: string,
  ): string {
    const timestamp = Date.now();
    const randomStr = crypto.randomBytes(8).toString('hex');
    const ext = filename ? filename.split('.').pop() : 'bin';
    
    return `${fileType}/${timestamp}_${randomStr}.${ext}`;
  }

  /**
   * 删除文件（可选功能）
   */
  async deleteFile(fileUrl: string): Promise<boolean> {
    if (!this.accessKey) {
      this.logger.warn('[开发环境] 跳过文件删除');
      return true;
    }

    try {
      const key = this.extractKeyFromUrl(fileUrl);
      const config = new qiniu.conf.Config();
      const bucketManager = new qiniu.rs.BucketManager(this.mac, config);

      return new Promise((resolve, reject) => {
        bucketManager.delete(this.bucket, key, (err: any, respBody: any, respInfo: any) => {
          if (err) {
            this.logger.error(`文件删除失败: ${err.message}`);
            reject(false);
          } else {
            this.logger.log(`文件删除成功: ${key}`);
            resolve(true);
          }
        });
      });
    } catch (error) {
      this.logger.error(`文件删除异常: ${error.message}`);
      return false;
    }
  }

  /**
   * 从URL中提取文件Key
   */
  private extractKeyFromUrl(url: string): string {
    const urlObj = new URL(url);
    return urlObj.pathname.substring(1); // 移除开头的 '/'
  }

  /**
   * 保存文件到本地（开发环境使用）
   */
  private async saveToLocal(
    file: Buffer,
    filename: string,
    fileType: 'image' | 'audio' | 'video',
  ): Promise<string> {
    try {
      // 创建上传目录
      const uploadDir = path.join(process.cwd(), 'uploads', fileType);
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }

      // 生成唯一文件名
      const timestamp = Date.now();
      const ext = path.extname(filename) || this.getDefaultExtension(fileType);
      const newFilename = `${timestamp}_${crypto.randomBytes(8).toString('hex')}${ext}`;
      const filePath = path.join(uploadDir, newFilename);

      // 写入文件
      fs.writeFileSync(filePath, file);

      // 获取服务器地址
      const serverUrl = this.configService.get<string>('SERVER_URL') || 'http://localhost:3000';
      const fileUrl = `${serverUrl}/uploads/${fileType}/${newFilename}`;

      this.logger.log(`[本地存储] 文件保存成功: ${fileUrl}`);
      return fileUrl;
    } catch (error) {
      this.logger.error(`本地文件保存失败: ${error.message}`);
      throw new BadRequestException('文件保存失败');
    }
  }

  /**
   * 获取默认文件扩展名
   */
  private getDefaultExtension(fileType: 'image' | 'audio' | 'video'): string {
    const extensions: Record<string, string> = {
      image: '.jpg',
      audio: '.mp3',
      video: '.mp4',
    };
    return extensions[fileType] || '.bin';
  }
}

