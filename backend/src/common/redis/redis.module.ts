import { Module, Global } from '@nestjs/common';
import { RedisService } from './redis.service';

/**
 * 全局 Redis 模块
 * 提供缓存、验证码等分布式存储能力
 */
@Global()
@Module({
  providers: [RedisService],
  exports: [RedisService],
})
export class RedisModule {}