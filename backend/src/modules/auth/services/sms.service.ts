import { Injectable, Logger, BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

/**
 * 短信验证码服务
 * 集成阿里云短信服务
 */
@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);
  private readonly accessKeyId: string;
  private readonly accessKeySecret: string;
  private readonly signName: string;
  private readonly templateCode: string;

  constructor(private configService: ConfigService) {
    this.accessKeyId = this.configService.get<string>('ALIYUN_ACCESS_KEY_ID') || '';
    this.accessKeySecret = this.configService.get<string>('ALIYUN_ACCESS_KEY_SECRET') || '';
    this.signName = this.configService.get<string>('ALIYUN_SMS_SIGN_NAME') || '长者伴';
    this.templateCode = this.configService.get<string>('ALIYUN_SMS_TEMPLATE_CODE') || '';
  }

  /**
   * 发送验证码
   * @param phone 手机号
   * @param code 验证码
   */
  async sendVerificationCode(phone: string, code: string): Promise<boolean> {
    try {
      // 在开发环境中，直接返回成功（方便测试）
      const env = this.configService.get<string>('NODE_ENV');
      if (env === 'development') {
        this.logger.log(`[开发环境] 发送验证码到 ${phone}: ${code}`);
        return true;
      }

      // 生产环境调用阿里云 SMS API
      const result = await this.sendAliyunSms(phone, code);
      
      if (result) {
        this.logger.log(`验证码发送成功: ${phone}`);
        return true;
      } else {
        this.logger.error(`验证码发送失败: ${phone}`);
        return false;
      }
    } catch (error) {
      this.logger.error(`发送验证码异常: ${error.message}`);
      throw new BadRequestException('验证码发送失败，请稍后重试');
    }
  }

  /**
   * 调用阿里云短信 API
   * 文档: https://help.aliyun.com/document_detail/101414.html
   */
  private async sendAliyunSms(phone: string, code: string): Promise<boolean> {
    if (!this.accessKeyId || !this.accessKeySecret) {
      // 未配置凭据时绝不能在生产静默"发送成功"，否则用户永远收不到验证码
      if (this.configService.get<string>('NODE_ENV') === 'production') {
        this.logger.error('阿里云短信服务未配置，生产环境无法发送验证码');
        throw new ServiceUnavailableException('短信服务未配置，请联系管理员');
      }
      this.logger.warn('阿里云短信服务未配置，跳过发送（非生产环境）');
      return true;
    }

    const params: Record<string, string> = {
      AccessKeyId: this.accessKeyId,
      Action: 'SendSms',
      Format: 'JSON',
      PhoneNumbers: phone,
      SignName: this.signName,
      TemplateCode: this.templateCode,
      TemplateParam: JSON.stringify({ code }),
      SignatureMethod: 'HMAC-SHA1',
      SignatureNonce: crypto.randomUUID(),
      SignatureVersion: '1.0',
      Timestamp: new Date().toISOString(),
      Version: '2017-05-25',
    };

    // 生成签名
    const signature = this.generateSignature(params);
    params.Signature = signature;

    // 发送 HTTP 请求
    const url = 'https://dysmsapi.aliyuncs.com/';
    const queryString = Object.keys(params)
      .sort()
      .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
      .join('&');

    try {
      const response = await fetch(`${url}?${queryString}`, {
        method: 'GET',
      });

      const result = await response.json();
      
      if (result.Code === 'OK') {
        return true;
      } else {
        this.logger.error(`阿里云短信发送失败: ${JSON.stringify(result)}`);
        return false;
      }
    } catch (error) {
      this.logger.error(`阿里云短信请求异常: ${error.message}`);
      return false;
    }
  }

  /**
   * 生成阿里云 API 签名
   */
  private generateSignature(params: Record<string, string>): string {
    const sortedKeys = Object.keys(params).sort();
    const canonicalizedQueryString = sortedKeys
      .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
      .join('&');

    const stringToSign = `GET&${encodeURIComponent('/')}&${encodeURIComponent(canonicalizedQueryString)}`;
    
    const hmac = crypto.createHmac('sha1', `${this.accessKeySecret}&`);
    hmac.update(stringToSign);
    
    return hmac.digest('base64');
  }
}

