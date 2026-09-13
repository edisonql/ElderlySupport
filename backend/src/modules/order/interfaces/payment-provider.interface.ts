/**
 * 支付 Provider 抽象接口。
 *
 * 所有真实支付接入都必须实现此接口。当前仅提供 mock 实现，
 * 且仅在开发环境且显式开启 ENABLE_MOCK_PAYMENT=true 时可用，
 * 防止生产环境以模拟成功冒充真实支付。
 */
export interface PaymentProvider {
  /** 唯一标识，如 wechat / alipay */
  readonly name: string;

  /**
   * 创建支付请求，返回需要前端发起的支付参数。
   * 真实实现应返回微信 JSAPI/APP 或支付宝支付所需参数结构。
   */
  createPayment(params: CreatePaymentParams): Promise<CreatePaymentResult>;

  /**
   * 处理支付回调/异步通知，返回标准化结果。
   * 真实实现必须校验签名、订单号与金额。
   */
  handleNotify(raw: any): Promise<NotifyResult>;

  /**
   * 查询支付状态（可选，用于对账与补单）。
   */
  queryPayment?(params: QueryPaymentParams): Promise<QueryPaymentResult>;
}

export interface CreatePaymentParams {
  orderNo: string;
  amount: number; // 单位：元
  subject: string;
  userId: string;
}

export interface CreatePaymentResult {
  success: boolean;
  /** 前端发起支付所需参数（不同渠道结构不同） */
  payParams: Record<string, any>;
  /** 第三方交易号（若创建时已返回） */
  thirdPartyNo?: string;
  message?: string;
}

export interface NotifyResult {
  success: boolean;
  orderNo: string;
  thirdPartyNo: string;
  /** 实付金额（元），用于与订单金额核对 */
  amount: number;
  /** true 表示这是重复通知，应幂等处理 */
  duplicate?: boolean;
  message?: string;
}

export interface QueryPaymentParams {
  orderNo: string;
}

export interface QueryPaymentResult {
  paid: boolean;
  orderNo: string;
  thirdPartyNo?: string;
  amount?: number;
}