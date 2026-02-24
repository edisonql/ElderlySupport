import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
} from '@nestjs/common';
import { HealthService } from './health.service';
import { CreateHealthRecordDto } from './dto/create-health-record.dto';
import { CreateMedicineDto } from './dto/create-medicine.dto';
import { CreateMedicineRecordDto } from './dto/create-medicine-record.dto';
import { CurrentUser, UserPayload } from '../../common/decorators/current-user.decorator';

/**
 * 健康管理控制器
 */
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  // ==================== 健康档案 ====================

  /**
   * 创建健康记录
   * POST /api/v1/health/records
   */
  @Post('records')
  @HttpCode(HttpStatus.CREATED)
  async createRecord(
    @CurrentUser() user: UserPayload,
    @Body() dto: CreateHealthRecordDto,
  ) {
    const record = await this.healthService.createHealthRecord(user.userId, dto);
    return {
      message: '创建成功',
      data: record,
    };
  }

  /**
   * 获取健康记录列表
   * GET /api/v1/health/records
   */
  @Get('records')
  async getRecords(
    @CurrentUser() user: UserPayload,
    @Query('type') typeStr?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('page') pageStr?: string,
    @Query('limit') limitStr?: string,
  ) {
    // 手动转换参数，避免ParseIntPipe在参数为空时报错
    const type = typeStr ? parseInt(typeStr, 10) : undefined;
    const page = pageStr ? parseInt(pageStr, 10) : 1;
    const limit = limitStr ? parseInt(limitStr, 10) : 20;

    const result = await this.healthService.getHealthRecords(
      user.userId,
      type,
      startDate,
      endDate,
      page,
      limit,
    );
    return {
      message: '获取成功',
      data: result,
    };
  }

  /**
   * 获取健康记录详情
   * GET /api/v1/health/records/:id
   */
  @Get('records/:id')
  async getRecord(
    @CurrentUser() user: UserPayload,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const record = await this.healthService.getHealthRecord(user.userId, id);
    return {
      message: '获取成功',
      data: record,
    };
  }

  /**
   * 删除健康记录
   * DELETE /api/v1/health/records/:id
   */
  @Delete('records/:id')
  async deleteRecord(
    @CurrentUser() user: UserPayload,
    @Param('id', ParseIntPipe) id: number,
  ) {
    await this.healthService.deleteHealthRecord(user.userId, id);
    return {
      message: '删除成功',
    };
  }

  /**
   * 获取健康统计
   * GET /api/v1/health/stats
   */
  @Get('stats')
  async getStats(
    @CurrentUser() user: UserPayload,
    @Query('days') daysStr?: string,
  ) {
    const days = daysStr ? parseInt(daysStr, 10) : 30;
    const stats = await this.healthService.getHealthStats(user.userId, days);
    return {
      message: '获取成功',
      data: stats,
    };
  }

  // ==================== 药品管理 ====================

  /**
   * 添加药品
   * POST /api/v1/health/medicines
   */
  @Post('medicines')
  @HttpCode(HttpStatus.CREATED)
  async createMedicine(
    @CurrentUser() user: UserPayload,
    @Body() dto: CreateMedicineDto,
  ) {
    const medicine = await this.healthService.createMedicine(user.userId, dto);
    return {
      message: '添加成功',
      data: medicine,
    };
  }

  /**
   * 获取药品列表
   * GET /api/v1/health/medicines
   */
  @Get('medicines')
  async getMedicines(@CurrentUser() user: UserPayload) {
    const medicines = await this.healthService.getMedicines(user.userId);
    return {
      message: '获取成功',
      data: medicines,
    };
  }

  /**
   * 更新药品
   * PATCH /api/v1/health/medicines/:id
   */
  @Patch('medicines/:id')
  async updateMedicine(
    @CurrentUser() user: UserPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: Partial<CreateMedicineDto>,
  ) {
    const medicine = await this.healthService.updateMedicine(user.userId, id, dto);
    return {
      message: '更新成功',
      data: medicine,
    };
  }

  /**
   * 删除药品
   * DELETE /api/v1/health/medicines/:id
   */
  @Delete('medicines/:id')
  async deleteMedicine(
    @CurrentUser() user: UserPayload,
    @Param('id', ParseIntPipe) id: number,
  ) {
    await this.healthService.deleteMedicine(user.userId, id);
    return {
      message: '删除成功',
    };
  }

  // ==================== 用药记录 ====================

  /**
   * 创建用药记录
   * POST /api/v1/health/medicine-records
   */
  @Post('medicine-records')
  @HttpCode(HttpStatus.CREATED)
  async createMedicineRecord(
    @CurrentUser() user: UserPayload,
    @Body() dto: CreateMedicineRecordDto,
  ) {
    const record = await this.healthService.createMedicineRecord(user.userId, dto);
    return {
      message: '创建成功',
      data: record,
    };
  }

  /**
   * 获取用药记录
   * GET /api/v1/health/medicine-records
   */
  @Get('medicine-records')
  async getMedicineRecords(
    @CurrentUser() user: UserPayload,
    @Query('medicineId') medicineIdStr?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('page') pageStr?: string,
    @Query('limit') limitStr?: string,
  ) {
    const medicineId = medicineIdStr ? parseInt(medicineIdStr, 10) : undefined;
    const page = pageStr ? parseInt(pageStr, 10) : 1;
    const limit = limitStr ? parseInt(limitStr, 10) : 20;

    const result = await this.healthService.getMedicineRecords(
      user.userId,
      medicineId,
      startDate,
      endDate,
      page,
      limit,
    );
    return {
      message: '获取成功',
      data: result,
    };
  }

  /**
   * 获取今日用药提醒
   * GET /api/v1/health/reminders/today
   */
  @Get('reminders/today')
  async getTodayReminders(@CurrentUser() user: UserPayload) {
    const reminders = await this.healthService.getTodayReminders(user.userId);
    return {
      message: '获取成功',
      data: reminders,
    };
  }
}
