import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../../prisma/prisma.service';
import { SmsService } from './sms.service';
import { RegisterDto } from '../dto/register.dto';
import { LoginDto } from '../dto/login.dto';
import { ConfigService } from '@nestjs/config';

/**
 * 认证服务
 * 处理用户注册、登录、验证码等业务逻辑
 */
@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  // 验证码存储（生产环境应使用 Redis）
  private readonly verificationCodes = new Map<string, { code: string; expireAt: number }>();

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private smsService: SmsService,
    private configService: ConfigService,
  ) {
    // 每5分钟清理一次过期验证码
    setInterval(() => this.cleanExpiredCodes(), 5 * 60 * 1000);
  }

  /**
   * 发送验证码
   */
  async sendVerificationCode(phone: string): Promise<void> {
    // 检查发送频率（1分钟内只能发送一次）
    const existing = this.verificationCodes.get(phone);
    if (existing && existing.expireAt > Date.now()) {
      const remainingSeconds = Math.ceil((existing.expireAt - Date.now()) / 1000);
      if (remainingSeconds > 240) {
        // 距离上次发送不到1分钟
        throw new BadRequestException(`请${300 - (300 - remainingSeconds)}秒后再试`);
      }
    }

    // 生成6位验证码
    const code = Math.random().toString().slice(2, 8);
    
    // 发送短信
    const success = await this.smsService.sendVerificationCode(phone, code);
    if (!success) {
      throw new BadRequestException('验证码发送失败');
    }

    // 保存验证码（5分钟有效期）
    this.verificationCodes.set(phone, {
      code,
      expireAt: Date.now() + 5 * 60 * 1000,
    });

    this.logger.log(`验证码已发送: ${phone} -> ${code} (开发环境日志)`);
  }

  /**
   * 验证验证码
   */
  private verifyCode(phone: string, code: string): boolean {
    // 开发环境：接受固定验证码 123456
    const isDev = this.configService.get('NODE_ENV') === 'development';
    if (isDev && code === '123456') {
      this.logger.log(`[开发环境] 使用固定验证码登录: ${phone}`);
      return true;
    }

    const stored = this.verificationCodes.get(phone);
    
    if (!stored) {
      return false;
    }

    if (stored.expireAt < Date.now()) {
      this.verificationCodes.delete(phone);
      return false;
    }

    if (stored.code !== code) {
      return false;
    }

    // 验证成功后删除验证码（一次性使用）
    this.verificationCodes.delete(phone);
    return true;
  }

  /**
   * 用户注册
   */
  async register(dto: RegisterDto) {
    // 验证验证码
    if (!this.verifyCode(dto.phone, dto.code)) {
      throw new BadRequestException('验证码错误或已过期');
    }

    // 检查手机号是否已注册
    const existingUser = await this.prisma.user.findUnique({
      where: { phone: dto.phone },
    });

    if (existingUser) {
      throw new BadRequestException('该手机号已注册');
    }

    // 创建用户
    const user = await this.prisma.user.create({
      data: {
        phone: dto.phone,
        nickname: dto.nickname,
        gender: dto.gender || 0,
        role: dto.role || 1, // 默认为老人角色
        status: 1,
      },
    });

    // 生成 JWT Token
    const token = this.generateToken(user.id, user.phone, user.role);

    return {
      token,
      user: {
        id: user.id.toString(),
        phone: user.phone,
        nickname: user.nickname,
        avatar: user.avatar,
        role: user.role,
      },
    };
  }

  /**
   * 用户登录
   */
  async login(dto: LoginDto) {
    // 验证验证码
    if (!this.verifyCode(dto.phone, dto.code)) {
      throw new UnauthorizedException('验证码错误或已过期');
    }

    // 查找用户
    const user = await this.prisma.user.findUnique({
      where: { phone: dto.phone },
    });

    if (!user) {
      throw new UnauthorizedException('用户不存在，请先注册');
    }

    if (user.status !== 1) {
      throw new UnauthorizedException('账号已被禁用');
    }

    // 更新最后登录时间
    await this.prisma.user.update({
      where: { id: user.id },
      data: { 
        lastLoginAt: new Date(),
        lastActiveAt: new Date(),
      },
    });

    // 生成 JWT Token
    const token = this.generateToken(user.id, user.phone, user.role);

    return {
      token,
      user: {
        id: user.id.toString(),
        phone: user.phone,
        nickname: user.nickname,
        avatar: user.avatar,
        role: user.role,
      },
    };
  }

  /**
   * 生成 JWT Token
   */
  private generateToken(userId: bigint, phone: string, role: number): string {
    const payload = {
      sub: userId.toString(),
      phone,
      role,
    };

    return this.jwtService.sign(payload, {
      expiresIn: '7d', // Token 有效期 7 天
    });
  }

  /**
   * 清理过期验证码
   */
  private cleanExpiredCodes(): void {
    const now = Date.now();
    let count = 0;
    
    for (const [phone, data] of this.verificationCodes.entries()) {
      if (data.expireAt < now) {
        this.verificationCodes.delete(phone);
        count++;
      }
    }

    if (count > 0) {
      this.logger.debug(`已清理 ${count} 个过期验证码`);
    }
  }
}

