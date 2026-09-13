import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { MongooseModule } from '@nestjs/mongoose';
import { APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { UserModule } from './modules/user/user.module';
import { HealthModule } from './modules/health/health.module';
import { StoryModule } from './modules/story/story.module';
import { SocialModule } from './modules/social/social.module';
import { FriendModule } from './modules/friend/friend.module';
import { AiModule } from './modules/ai/ai.module';
import { OrderModule } from './modules/order/order.module';
import { UploadModule } from './modules/upload/upload.module';
import { RedisModule } from './common/redis/redis.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';

@Module({
  imports: [
    // 配置模块
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    // 限流模块
    ThrottlerModule.forRoot([
      {
        ttl: 60000, // 60秒
        limit: 100, // 最多100次请求
      },
    ]),

    // 定时任务模块
    ScheduleModule.forRoot(),

    // MongoDB 连接
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => {
        const uri = configService.get<string>('MONGO_URI');
        if (!uri) {
          throw new Error('缺少环境变量 MONGO_URI，拒绝以默认连接串启动');
        }
        return { uri };
      },
      inject: [ConfigService],
    }),

    // 数据库模块
    PrismaModule,
    RedisModule,

    // 业务模块
    AuthModule,
    UserModule,
    HealthModule,
    StoryModule,
    SocialModule,
    FriendModule,
    AiModule,
    OrderModule,
    UploadModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    // 全局限流守卫（须在 JWT 守卫之前生效，防止验证码/登录接口被刷）
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    // 全局JWT认证守卫
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}

