import { Injectable, Logger } from '@nestjs/common';
import type {
  PaymentProvider,
  CreatePaymentParams,
  CreatePaymentResult,
  NotifyResult,
  QueryPaymentParams,
  QueryPaymentResult,
} from '../interfaces/payment-provider.interface';

/**
 * 模拟支付 Provider。
 *
 * 仅限开发环境且 ENABLE_MOCK_PAYMENT=true 时使用，不会产生真实交易。
 * 生产环境调用此 provider 将直接抛出异常。
 */
@Injectable()
export class MockPaymentProvider implements PaymentProvider {
  readonly name = 'mock';
  private readonly logger = new Logger(MockPaymentProvider.name);

  async createPayment(params: CreatePaymentParams): Promise<CreatePaymentResult> {
    this.logger.log(`[MOCK] 创建支付: orderNo=${params.orderNo}, amount=${params.amount}`);

    if (process.env.NODE_ENV === 'production') {
      throw new Error('生产环境不允许使用模拟支付');
    }

    return {
      success: true,
      payParams: {
        mockMode: true,
        orderNo: params.orderNo,
        amount: params.amount,
        message: '模拟支付，请调用 confirmPayment 完成',
      },
      thirdPartyNo: `MOCK_${Date.now()}`,
      message: '模拟支付参数已生成',
    };
  }

  async handleNotify(raw: any): Promise<NotifyResult> {
    this.logger.log(`[MOCK] 支付通知: ${JSON.stringify(raw)}`);
    return {
      success: true,
      orderNo: raw.orderNo || '',
      thirdPartyNo: `MOCK_${Date.now()}`,
      amount: raw.amount || 0,
      message: '模拟支付通知处理成功',
    };
  }

  async queryPayment(params: QueryPaymentParams): Promise<QueryPaymentResult> {
    this.logger.log(`[MOCK] 查询支付: orderNo=${params.orderNo}`);
    return {
      paid: true,
      orderNo: params.orderNo,
      thirdPartyNo: `MOCK_${Date.now()}`,
      amount: 0,
    };
  }
}