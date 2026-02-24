import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor() {
    super({
      log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
    });
  }

  async onModuleInit() {
    await this.$connect();
    console.log('✅ 数据库连接成功');
  }

  async onModuleDestroy() {
    await this.$disconnect();
    console.log('🔌 数据库连接已关闭');
  }

  // 清理函数（用于测试）
  async cleanDatabase() {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('不能在生产环境清理数据库');
    }

    const models = Reflect.ownKeys(this).filter(
      (key) => typeof key === 'string' && key[0] !== '_' && key !== '$connect' && key !== '$disconnect',
    ) as string[];

    return Promise.all(models.map((modelKey) => (this as any)[modelKey].deleteMany()));
  }
}

