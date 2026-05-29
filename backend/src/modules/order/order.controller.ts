import { Controller, Get, Post, Body, Query, Request } from '@nestjs/common';
import { OrderService } from './order.service';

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
    return await this.orderService.createAndPayOrder(userId, serviceId, paymentMethod);
  }
}
