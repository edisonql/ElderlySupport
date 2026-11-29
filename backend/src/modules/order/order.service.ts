import { Injectable, NotFoundException, BadRequestException, Logger, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { PaymentFactory } from './providers/payment-factory';
import type { NotifyResult, CreatePaymentResult } from './interfaces/payment-provider.interface';

@Injectable()
export class OrderService {
  private readonly logger = new Logger(OrderService.name);

  constructor(private prisma: PrismaService, private paymentFactory: PaymentFactory) {}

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
   * 创建待支付订单。
   *
   * 订单必然落库（status=0 待支付），即使支付渠道下单失败也要留下记录：
   * 否则用户「点了没反应」，客服/运营无法定位是渠道故障还是用户放弃。
   * 失败详情写入错误日志与该订单的 payment 流水，便于对账与后续补单。
   */
  async createOrder(userId: string, serviceId: string, paymentMethod: string) {
    if (!['wechat', 'alipay'].includes(paymentMethod)) {
      throw new BadRequestException('不支持的支付方式');
    }

    const service = await this.prisma.service.findUnique({
      where: { id: BigInt(serviceId) },
    });
    if (!service || service.status !== 1) {
      throw new NotFoundException('服务不存在');
    }

    const user = await this.prisma.user.findUnique({ where: { id: BigInt(userId) } });
    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    const orderNo = `ORD${Date.now()}${Math.floor(Math.random() * 1000)}`;

    // 先落库，保证任何后续失败都有据可查
    const order = await this.prisma.order.create({
      data: {
        orderNo,
        userId: BigInt(userId),
        serviceId: BigInt(serviceId),
        serviceTime: new Date(),
        contactName: user.nickname || '用户',
        contactPhone: user.phone,
        originalPrice: service.price,
        finalPrice: service.price,
        status: 0,
      },
    });

    const provider = this.paymentFactory.getProvider(paymentMethod);
    const paymentNo = `PAY${Date.now()}${Math.floor(Math.random() * 1000)}`;

    let paymentResult: CreatePaymentResult | undefined;
    let failReason = '';
    try {
      paymentResult = await provider.createPayment({
        orderNo,
        amount: Number(service.price),
        subject: service.name,
        userId,
      });
      if (!paymentResult.success) {
        failReason = paymentResult.message || '支付渠道下单失败';
      }
    } catch (e: any) {
      failReason = e?.message || '支付渠道异常';
      this.logger.error(
        `创建支付失败: orderNo=${orderNo}, method=${paymentMethod}, error=${failReason}`,
      );
    }

    // 支付失败也记流水（status=2），便于统计失败率与排查原因
    await this.prisma.payment.create({
      data: {
        orderId: order.id,
        userId: order.userId,
        paymentNo,
        amount: order.finalPrice,
        paymentMethod,
        status: failReason ? 2 : 0,
        thirdPartyResponse: failReason || null,
      },
    });

    if (failReason || !paymentResult) {
      throw new ServiceUnavailableException(
        !paymentResult || failReason.includes('未接入') || failReason.includes('未配置')
          ? '该支付方式暂未开通，请稍后重试'
          : '支付服务暂时不可用，请稍后重试',
      );
    }

    return {
      success: true,
      orderNo: order.orderNo,
      orderId: order.id.toString(),
      amount: Number(order.finalPrice),
      paymentMethod,
      status: order.status,
      payParams: paymentResult.payParams,
      message: paymentResult.message || '订单已创建，请完成支付',
    };
  }

  /**
   * 处理支付成功通知（用户端确认支付）。
   * 真实支付接入前，仅允许显式开启的开发模拟支付。
   */
  async confirmPayment(userId: string, orderNo: string, paymentMethod: string, amount: number, thirdPartyNo?: string) {
    if (!this.paymentFactory.isMockEnabled()) {
      throw new BadRequestException('支付服务尚未配置');
    }
    if (!['wechat', 'alipay'].includes(paymentMethod) || !Number.isFinite(amount)) {
      throw new BadRequestException('支付参数无效');
    }

    return this.prisma.$transaction((tx) =>
      this.settlePayment(tx, {
        userId,
        orderNo,
        paymentMethod,
        amount,
        thirdPartyNo,
      }),
    );
  }

  /**
   * 处理支付渠道异步通知回调。
   *
   * 真实接入前（微信/支付宝未配置），provider.handleNotify 会抛出"尚未接入"，
   * 此方法返回失败结果，不会发放任何权益，避免以模拟成功冒充真实支付。
   */
  async handlePaymentNotify(method: string, raw: any, signature?: string) {
    if (!['wechat', 'alipay'].includes(method)) {
      return { code: 'FAIL', message: '不支持的支付渠道' };
    }

    let result: NotifyResult;
    try {
      const provider = this.paymentFactory.getProvider(method);
      result = await provider.handleNotify(raw);
    } catch (e: any) {
      this.logger.error(`支付渠道通知处理失败: method=${method}, error=${e?.message}`);
      return { code: 'FAIL', message: '支付渠道尚未接入或通知校验失败' };
    }

    if (!result.success || !result.orderNo) {
      return { code: 'FAIL', message: result.message || '支付通知校验失败' };
    }
    if (!Number.isFinite(result.amount) || result.amount <= 0) {
      return { code: 'FAIL', message: '支付通知金额无效' };
    }

    const outcome = await this.prisma.$transaction((tx) =>
      this.settlePayment(tx, {
        orderNo: result.orderNo,
        paymentMethod: method,
        amount: result.amount,
        thirdPartyNo: result.thirdPartyNo,
        signature,
      }).catch(() => null),
    );
    if (!outcome) {
      return { code: 'FAIL', message: '订单结算失败' };
    }
    return { code: 'SUCCESS', ...outcome };
  }

  /**
   * 幂等结算订单：校验订单与金额后，创建支付流水、更新订单状态并延长 AI 订阅权益。
   * 仅在事务内调用。
   */
  private async settlePayment(
    tx: any,
    opts: { userId?: string; orderNo: string; paymentMethod: string; amount: number; thirdPartyNo?: string; signature?: string },
  ) {
    const order = await tx.order.findUnique({ where: { orderNo: opts.orderNo }, include: { service: true } });
    if (!order) {
      throw new NotFoundException('订单不存在');
    }
    if (opts.userId && order.userId.toString() !== opts.userId) {
      throw new NotFoundException('订单不存在');
    }
    if (Number(order.finalPrice) !== opts.amount) {
      throw new BadRequestException('支付金额不匹配');
    }
    if (order.status !== 0) {
      if ([1, 2, 3, 4].includes(order.status)) {
        return { success: true, orderNo: opts.orderNo, status: order.status, duplicate: true, message: '订单已支付' };
      }
      throw new BadRequestException('订单当前状态不可支付');
    }

    const paidAt = new Date();
    await tx.payment.create({
      data: {
        orderId: order.id,
        userId: order.userId,
        paymentNo: `PAY${Date.now()}${Math.floor(Math.random() * 1000)}`,
        amount: order.finalPrice,
        paymentMethod: opts.paymentMethod,
        status: 1,
        paidAt,
        thirdPartyNo: opts.thirdPartyNo || `MOCK_${opts.paymentMethod.toUpperCase()}_${order.orderNo}`,
      },
    });
    await tx.order.update({ where: { id: order.id }, data: { status: 1, paidAt } });

    const monthsToAdd = order.service.unit === '半年' ? 6 : order.service.unit === '年' ? 12 : 1;
    const user = await tx.user.findUnique({ where: { id: order.userId } });
    if (!user) {
      throw new NotFoundException('用户不存在');
    }
    const currentExpire = user.aiSubscriptionExpireAt && user.aiSubscriptionExpireAt > paidAt
      ? user.aiSubscriptionExpireAt
      : paidAt;
    const newExpireAt = new Date(currentExpire);
    newExpireAt.setMonth(newExpireAt.getMonth() + monthsToAdd);
    await tx.user.update({ where: { id: order.userId }, data: { aiSubscriptionExpireAt: newExpireAt } });

    this.logger.log(`订单结算成功: orderNo=${opts.orderNo}, amount=${opts.amount}, method=${opts.paymentMethod}`);

    return { success: true, orderNo: opts.orderNo, status: 1, message: '支付成功，权益已生效', newExpireAt };
  }

  /**
   * 获取订单列表
   */
  async getOrders(userId: string, page: number = 1, limit: number = 20, status?: number) {
    const skip = (page - 1) * limit;
    const where: any = { userId: BigInt(userId) };
    if (status !== undefined) {
      where.status = status;
    }

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        include: { service: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      list: orders.map((o) => ({
        id: o.id.toString(),
        orderNo: o.orderNo,
        serviceName: o.service.name,
        serviceCategory: o.service.category,
        originalPrice: Number(o.originalPrice),
        finalPrice: Number(o.finalPrice),
        status: o.status,
        serviceTime: o.serviceTime,
        paidAt: o.paidAt,
        cancelledAt: o.cancelledAt,
        cancelReason: o.cancelReason,
        createdAt: o.createdAt,
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * 获取订单详情
   */
  async getOrderDetail(userId: string, orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: BigInt(orderId) },
      include: {
        service: true,
        payments: true,
        review: true,
      },
    });

    if (!order) {
      throw new NotFoundException('订单不存在');
    }

    if (order.userId.toString() !== userId) {
      throw new NotFoundException('订单不存在');
    }

    return {
      id: order.id.toString(),
      orderNo: order.orderNo,
      service: {
        id: order.service.id.toString(),
        name: order.service.name,
        category: order.service.category,
        price: Number(order.service.price),
      },
      serviceTime: order.serviceTime,
      serviceLocation: order.serviceLocation,
      contactName: order.contactName,
      contactPhone: order.contactPhone,
      originalPrice: Number(order.originalPrice),
      discountAmount: Number(order.discountAmount),
      finalPrice: Number(order.finalPrice),
      status: order.status,
      paidAt: order.paidAt,
      acceptedAt: order.acceptedAt,
      startedAt: order.startedAt,
      finishedAt: order.finishedAt,
      cancelledAt: order.cancelledAt,
      cancelReason: order.cancelReason,
      isReviewed: order.isReviewed,
      payments: order.payments.map((p) => ({
        id: p.id.toString(),
        paymentNo: p.paymentNo,
        amount: Number(p.amount),
        paymentMethod: p.paymentMethod,
        status: p.status,
        paidAt: p.paidAt,
      })),
      review: order.review
        ? {
            id: order.review.id.toString(),
            rating: order.review.rating,
            content: order.review.content,
            createdAt: order.review.createdAt,
          }
        : null,
      createdAt: order.createdAt,
    };
  }

  /**
   * 取消订单
   */
  async cancelOrder(userId: string, orderId: string, reason?: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: BigInt(orderId) },
    });

    if (!order) {
      throw new NotFoundException('订单不存在');
    }

    if (order.userId.toString() !== userId) {
      throw new NotFoundException('订单不存在');
    }

    if (order.status === 5) {
      throw new BadRequestException('订单已取消');
    }

    if (order.status === 4 || order.status === 6) {
      throw new BadRequestException('已完成或已退款的订单无法取消');
    }

    const now = new Date();
    await this.prisma.order.update({
      where: { id: BigInt(orderId) },
      data: {
        status: 5,
        cancelledAt: now,
        cancelReason: reason || '用户取消',
      },
    });

    this.logger.log(`用户 ${userId} 取消了订单 ${orderId}`);

    return { message: '订单已取消' };
  }
}
