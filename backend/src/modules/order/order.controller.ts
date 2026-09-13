import { Controller, Get, Post, Param, Body, Query, Request, Headers } from '@nestjs/common';
import { OrderService } from './order.service';
import { PaymentFactory } from './providers/payment-factory';
import { Public } from '../../common/decorators/public.decorator';

@Controller('order')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Get('services')
  async getServices(@Query('category') category?: string) {
    const list = await this.orderService.getServices(category);
    return { list };
  }

  @Post('buy-service')
  async buyService(
    @Request() req: any,
    @Body('serviceId') serviceId: string,
    @Body('paymentMethod') paymentMethod: string
  ) {
    const userId = req.user.userId;
    return await this.orderService.createOrder(userId, serviceId, paymentMethod);
  }

  @Post('payment/confirm')
  async confirmPayment(
    @Request() req: any,
    @Body('orderNo') orderNo: string,
    @Body('paymentMethod') paymentMethod: string,
    @Body('amount') amount: number,
    @Body('thirdPartyNo') thirdPartyNo?: string,
  ) {
    return await this.orderService.confirmPayment(
      req.user.userId,
      orderNo,
      paymentMethod,
      Number(amount),
      thirdPartyNo,
    );
  }

  /**
   * 支付渠道异步通知回调。
   * 标记为 @Public() 因为第三方支付服务器回调不携带 JWT。
   * 真实接入时需校验签名、订单号与金额，此处通过 provider.handleNotify 实现。
   */
  @Public()
  @Post('payment/notify/:method')
  async paymentNotify(
    @Param('method') method: string,
    @Body() raw: any,
    @Headers('x-signature') signature?: string,
  ) {
    return await this.orderService.handlePaymentNotify(method, raw, signature);
  }

  @Get('list')
  async getOrders(
    @Request() req: any,
    @Query('page') pageStr?: string,
    @Query('limit') limitStr?: string,
    @Query('status') statusStr?: string,
  ) {
    const page = pageStr ? parseInt(pageStr, 10) : 1;
    const limit = limitStr ? parseInt(limitStr, 10) : 20;
    const status = statusStr ? parseInt(statusStr, 10) : undefined;
    const userId = req.user.userId;
    return await this.orderService.getOrders(userId, page, limit, status);
  }

  @Get(':id')
  async getOrderDetail(@Request() req: any, @Param('id') id: string) {
    const userId = req.user.userId;
    return await this.orderService.getOrderDetail(userId, id);
  }

  @Post(':id/cancel')
  async cancelOrder(
    @Request() req: any,
    @Param('id') id: string,
    @Body('reason') reason?: string,
  ) {
    const userId = req.user.userId;
    return await this.orderService.cancelOrder(userId, id, reason);
  }
}
