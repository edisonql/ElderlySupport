import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

/**
 * Redis 服务封装
 * 提供 get/set/del/ttl 等基础操作。
 * 当 Redis 不可用时自动降级为内存存储（供本地开发，生产环境应保证 Redis 可用）。
 */
@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis;
  private redisAvailable = false;

  // Redis 不可用时的内存兜底存储
  private readonly fallbackStore = new Map<string, { value: string; expireAt: number }>();

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.get<string>('REDIS_HOST') || 'localhost';
    const port = parseInt(this.configService.get<string>('REDIS_PORT') || '6379', 10);
    const password = this.configService.get<string>('REDIS_PASSWORD') || undefined;

    this.client = new Redis({
      host,
      port,
      password,
      lazyConnect: false,
      maxRetriesPerRequest: 5,
    });

    this.client.on('connect', () => {
      this.redisAvailable = true;
      this.logger.log(`Redis 已连接 (${host}:${port})`);
    });

    this.client.on('error', (err) => {
      this.redisAvailable = false;
      this.logger.warn(`Redis 暂不可用，已降级为内存存储: ${err.message}`);
    });
  }

  /**
   * 获取值
   */
  async get(key: string): Promise<string | null> {
    if (this.redisAvailable) {
      try {
        return await this.client.get(key);
      } catch (err) {
        this.redisAvailable = false;
      }
    }
    return this.getFromFallback(key);
  }

  /**
   * 设置值，可指定 TTL（秒）
   */
  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (this.redisAvailable) {
      try {
        if (ttlSeconds) {
          await this.client.set(key, value, 'EX', ttlSeconds);
        } else {
          await this.client.set(key, value);
        }
        return;
      } catch (err) {
        this.redisAvailable = false;
      }
    }
    this.fallbackStore.set(key, {
      value,
      expireAt: Date.now() + (ttlSeconds ?? 3600) * 1000,
    });
  }

  /**
   * 删除键
   */
  async del(key: string): Promise<void> {
    this.fallbackStore.delete(key);
    if (this.redisAvailable) {
      try {
        await this.client.del(key);
      } catch (err) {
        this.redisAvailable = false;
      }
    }
  }

  /**
   * 获取键剩余 TTL（秒）。键不存在或已过期返回 -1。
   */
  async ttl(key: string): Promise<number> {
    if (this.redisAvailable) {
      try {
        return await this.client.ttl(key);
      } catch (err) {
        this.redisAvailable = false;
      }
    }
    const item = this.fallbackStore.get(key);
    if (!item) return -1;
    const remaining = Math.ceil((item.expireAt - Date.now()) / 1000);
    return remaining > 0 ? remaining : -1;
  }

  async onModuleDestroy(): Promise<void> {
    this.client.disconnect();
  }

  private getFromFallback(key: string): string | null {
    const item = this.fallbackStore.get(key);
    if (!item) return null;
    if (item.expireAt < Date.now()) {
      this.fallbackStore.delete(key);
      return null;
    }
    return item.value;
  }
}