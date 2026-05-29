import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class OrderService {
  private readonly logger = new Logger(OrderService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * 获取服务列表（如果没有则初始化模拟数据）
   */
  async getServices(category?: string) {
    let services = await this.prisma.service.findMany({
      where: category ? { category, status: 1 } : { status: 1 },
      orderBy: { price: 'asc' },
    });

    // 如果数据库中没有数据，初始化AI陪伴套餐
    if (services.length === 0) {
      await this.prisma.service.createMany({
        data: [
          {
            name: '基础陪伴包 (包月)',
            category: 'ai_companion',
            description: '每日30次深度对话体验，基础情感支持',
            price: 29.9,
            unit: '月',
            status: 1,
          },
          {
            name: '无忧关怀包 (半年)',
            category: 'ai_companion',
            description: '不限次数对话，随时随地的陪伴',
            price: 168,
            unit: '半年',
            status: 1,
          },
          {
            name: '全天候贴心包 (全年)',
            category: 'ai_companion',
            description: '尊享全年无限次语音对话与情绪关怀',
            price: 298,
            unit: '年',
            status: 1,
          },
        ],
      });
      services = await this.prisma.service.findMany({
        where: { category: 'ai_companion', status: 1 },
        orderBy: { price: 'asc' },
      });
    }

    // 处理大整数 ID 转换为字符串
    return services.map(s => ({
      ...s,
      id: s.id.toString(),
      price: Number(s.price),
    }));
  }

  /**
   * 创建订单并模拟支付流程
   */
  async createAndPayOrder(userId: string, serviceId: string, paymentMethod: string) {
    const service = await this.prisma.service.findUnique({
      where: { id: BigInt(serviceId) },
    });

    if (!service) {
      throw new NotFoundException('服务不存在');
    }

    // 1. 生成模拟订单号
    const orderNo = `ORD${Date.now()}${Math.floor(Math.random() * 1000)}`;
    const paymentNo = `PAY${Date.now()}${Math.floor(Math.random() * 1000)}`;

    // 2. 计算过期时间（简单逻辑：按单位计算时长）
    let monthsToAdd = 1;
    if (service.unit === '半年') monthsToAdd = 6;
    if (service.unit === '年') monthsToAdd = 12;

    const user = await this.prisma.user.findUnique({ where: { id: BigInt(userId) } });
    if (!user) {
        throw new NotFoundException('用户不存在');
    }

    const now = new Date();
    // 如果已有未过期的订阅，则在原基础累加；否则从现在开始算
    const currentExpire = (user.aiSubscriptionExpireAt && user.aiSubscriptionExpireAt > now) 
        ? user.aiSubscriptionExpireAt 
        : now;
    
    const newExpireAt = new Date(currentExpire);
    newExpireAt.setMonth(newExpireAt.getMonth() + monthsToAdd);

    // 3. 事务处理：创建订单 -> 创建支付流水 -> 更新用户权益
    await this.prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          orderNo,
          userId: BigInt(userId),
          serviceId: BigInt(serviceId),
          serviceTime: new Date(),
          contactName: user.nickname || '用户',
          contactPhone: user.phone || '13800138000',
          originalPrice: service.price,
          finalPrice: service.price,
          status: 4, // 4已完成 (模拟支付成功)
          paidAt: new Date(),
          finishedAt: new Date(),
        },
      });

      await tx.payment.create({
        data: {
          orderId: order.id,
          userId: BigInt(userId),
          paymentNo,
          amount: service.price,
          paymentMethod, // 'wechat' or 'alipay'
          status: 1, // 1已支付
          paidAt: new Date(),
          thirdPartyNo: `MOCK_${paymentMethod.toUpperCase()}_${Date.now()}`,
        },
      });

      // 更新用户AI订阅权益
      await tx.user.update({
        where: { id: BigInt(userId) },
        data: {
          aiSubscriptionExpireAt: newExpireAt,
        },
      });
    });

    this.logger.log(`用户 ${userId} 成功购买服务 ${service.name}, 支付方式: ${paymentMethod}`);

    return {
      success: true,
      orderNo,
      message: '支付成功，权益已生效',
      newExpireAt,
    };
  }
}
