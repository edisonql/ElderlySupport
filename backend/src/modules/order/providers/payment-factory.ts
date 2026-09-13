import { Injectable, Logger } from '@nestjs/common';
import type { PaymentProvider } from '../interfaces/payment-provider.interface';
import { MockPaymentProvider } from './mock-payment.provider';
import { WechatPaymentProvider } from './wechat-payment.provider';
import { AlipayPaymentProvider } from './alipay-payment.provider';

/**
 * 支付 Provider 工厂。
 *
 * 根据配置选择支付渠道，真实支付接入前仅 mock 可用。
 * 生产环境保持 ENABLE_MOCK_PAYMENT=false，createPayment 将返回失败。
 */
@Injectable()
export class PaymentFactory {
  private readonly logger = new Logger(PaymentFactory.name);
  private readonly providers: Map<string, PaymentProvider> = new Map();
  private readonly mockEnabled: boolean;

  constructor(
    mockProvider: MockPaymentProvider,
    wechatProvider: WechatPaymentProvider,
    alipayProvider: AlipayPaymentProvider,
  ) {
    this.mockEnabled =
      process.env.NODE_ENV !== 'production' && process.env.ENABLE_MOCK_PAYMENT === 'true';

    this.providers.set('mock', mockProvider);
    this.providers.set('wechat', wechatProvider);
    this.providers.set('alipay', alipayProvider);

    if (this.mockEnabled) {
      this.logger.warn('模拟支付已启用，仅限开发调试使用');
    }
  }

  /**
   * 获取指定支付方式的 Provider。
   * 生产环境若无真实支付配置，返回 mock provider 但会拒绝创建支付。
   */
  getProvider(method: string): PaymentProvider {
    if (this.mockEnabled) {
      return this.providers.get('mock')!;
    }

    const provider = this.providers.get(method);
    if (!provider) {
      throw new Error(`不支持的支付方式: ${method}`);
    }
    return provider;
  }

  /** 当前是否处于模拟支付模式 */
  isMockEnabled(): boolean {
    return this.mockEnabled;
  }
}