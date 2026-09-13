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
 * 支付宝支付 Provider（占位实现）。
 *
 * TODO: 接入真实支付宝支付：
 *  - 使用 ALIPAY_APP_ID / ALIPAY_PRIVATE_KEY / ALIPAY_PUBLIC_KEY 初始化 SDK
 *  - createPayment: 调用支付宝 APP/网页支付接口，返回 orderStr 或 form 表单
 *  - handleNotify: 验证签名、校验通知参数、校验订单号与金额
 *  - queryPayment: 调用支付宝交易查询接口
 *  - 退款：通过 refund 方法调用支付宝退款
 */
@Injectable()
export class AlipayPaymentProvider implements PaymentProvider {
  readonly name = 'alipay';
  private readonly logger = new Logger(AlipayPaymentProvider.name);

  async createPayment(params: CreatePaymentParams): Promise<CreatePaymentResult> {
    this.logger.warn(
      `[占位] 支付宝支付未接入。如需支付请先配置 ALIPAY_APP_ID/ALIPAY_PRIVATE_KEY/ALIPAY_PUBLIC_KEY，` +
      `然后实现 createPayment 方法。orderNo=${params.orderNo}`,
    );
    return {
      success: false,
      payParams: {},
      message: '支付宝尚未接入，请配置支付参数后重试',
    };
  }

  async handleNotify(raw: any): Promise<NotifyResult> {
    throw new Error('支付宝尚未接入');
  }

  async queryPayment(params: QueryPaymentParams): Promise<QueryPaymentResult> {
    throw new Error('支付宝尚未接入');
  }
}