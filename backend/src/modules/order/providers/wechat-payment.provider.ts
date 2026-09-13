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
 * 微信支付 Provider（占位实现）。
 *
 * TODO: 接入真实微信支付：
 *  - 使用 WECHAT_APP_ID / WECHAT_MCH_ID / WECHAT_API_KEY 初始化 SDK
 *  - createPayment: 调用微信 JSAPI/APP 统一下单接口，返回 prepay_id 及签名参数
 *  - handleNotify: 验证签名、解析通知 XML、校验订单号与金额
 *  - queryPayment: 调用微信订单查询接口
 *  - 退款：通过 refund 方法调用微信退款（需加载证书）
 */
@Injectable()
export class WechatPaymentProvider implements PaymentProvider {
  readonly name = 'wechat';
  private readonly logger = new Logger(WechatPaymentProvider.name);

  async createPayment(params: CreatePaymentParams): Promise<CreatePaymentResult> {
    this.logger.warn(
      `[占位] 微信支付未接入。如需支付请先配置 WECHAT_APP_ID/WECHAT_MCH_ID/WECHAT_API_KEY，` +
      `然后实现 createPayment 方法。orderNo=${params.orderNo}`,
    );
    return {
      success: false,
      payParams: {},
      message: '微信支付尚未接入，请配置支付参数后重试',
    };
  }

  async handleNotify(raw: any): Promise<NotifyResult> {
    throw new Error('微信支付尚未接入');
  }

  async queryPayment(params: QueryPaymentParams): Promise<QueryPaymentResult> {
    throw new Error('微信支付尚未接入');
  }
}