import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { OrderController } from './order.controller';
import { OrderService } from './order.service';
import { PaymentFactory } from './providers/payment-factory';
import { MockPaymentProvider } from './providers/mock-payment.provider';
import { WechatPaymentProvider } from './providers/wechat-payment.provider';
import { AlipayPaymentProvider } from './providers/alipay-payment.provider';

@Module({
  imports: [PrismaModule],
  controllers: [OrderController],
  providers: [
    OrderService,
    PaymentFactory,
    MockPaymentProvider,
    WechatPaymentProvider,
    AlipayPaymentProvider,
  ],
  exports: [OrderService, PaymentFactory],
})
export class OrderModule {}