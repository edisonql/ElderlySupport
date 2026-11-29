import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../../prisma/prisma.service';
import { SmsService } from './sms.service';
import { RedisService } from '../../../common/redis/redis.service';
import { RegisterDto } from '../dto/register.dto';
import { LoginDto } from '../dto/login.dto';
import { ConfigService } from '@nestjs/config';
import { randomInt } from 'crypto';

/**
 * 认证服务
 * 处理用户注册、登录、验证码等业务逻辑
 */
@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  // 验证码前缀
  private readonly CODE_PREFIX = 'sms_code:';
  // 频率限制前缀
  private readonly RATE_LIMIT_PREFIX = 'sms_rate:';
  // 验证码有效期 5 分钟
  private readonly CODE_TTL = 300;
  // 频率限制：1 分钟内不可重复发送
  private readonly RATE_LIMIT_TTL = 60;

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private smsService: SmsService,
    private configService: ConfigService,
    private redisService: RedisService,
  ) {}

  /**
   * 发送验证码
   */
  async sendVerificationCode(phone: string): Promise<void> {
    // 检查发送频率（1分钟内只能发送一次）
    const rateLimitKey = `${this.RATE_LIMIT_PREFIX}${phone}`;
    const remainingSeconds = await this.redisService.ttl(rateLimitKey);
    if (remainingSeconds > 0) {
      throw new BadRequestException(`请${remainingSeconds}秒后再试`);
    }

    // 生成6位验证码（使用密码学安全随机数，避免可预测）
    const code = randomInt(100000, 1000000).toString();

    // 发送短信
    const success = await this.smsService.sendVerificationCode(phone, code);
    if (!success) {
      throw new BadRequestException('验证码发送失败');
    }

    // 保存验证码到 Redis（5分钟有效期）
    const codeKey = `${this.CODE_PREFIX}${phone}`;
    await this.redisService.set(codeKey, code, this.CODE_TTL);

    // 设置频率限制（1分钟）
    await this.redisService.set(rateLimitKey, '1', this.RATE_LIMIT_TTL);

    // 仅非生产环境打印验证码，避免生产日志泄露凭据
    if (this.configService.get('NODE_ENV') !== 'production') {
      this.logger.log(`验证码已发送: ${phone} -> ${code} (开发环境日志)`);
    }
  }

  /**
   * 验证验证码
   */
  private async verifyCode(phone: string, code: string): Promise<boolean> {
    // 开发环境万能验证码：需显式开启 ENABLE_MOCK_SMS_CODE=true 且非生产环境，方便本地测试免去取码步骤
    const mockCode = this.configService.get<string>('MOCK_SMS_CODE') || '123456';
    if (
      this.configService.get<string>('NODE_ENV') !== 'production' &&
      this.configService.get<string>('ENABLE_MOCK_SMS_CODE') === 'true' &&
      code === mockCode
    ) {
      this.logger.warn(`[开发环境] 万能验证码通过校验: ${phone}`);
      return true;
    }

    const codeKey = `${this.CODE_PREFIX}${phone}`;
    const storedCode = await this.redisService.get(codeKey);

    if (!storedCode) {
      return false;
    }

    if (storedCode !== code) {
      return false;
    }

    // 验证成功后删除验证码（一次性使用）
    await this.redisService.del(codeKey);
    return true;
  }

  /**
   * 用户注册
   */
  async register(dto: RegisterDto) {
    // 验证验证码
    if (!(await this.verifyCode(dto.phone, dto.code))) {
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
    if (!(await this.verifyCode(dto.phone, dto.code))) {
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
}

