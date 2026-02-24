import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Cron, CronExpression } from '@nestjs/schedule';
import { CreateHealthRecordDto } from './dto/create-health-record.dto';
import { CreateMedicineDto } from './dto/create-medicine.dto';
import { CreateMedicineRecordDto } from './dto/create-medicine-record.dto';

/**
 * 健康管理服务
 */
@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(private prisma: PrismaService) {}

  // ==================== 健康档案 ====================

  /**
   * 创建健康记录
   */
  async createHealthRecord(userId: string, dto: CreateHealthRecordDto) {
    // 根据type映射recordType
    const recordTypeMap: Record<number, string> = {
      1: 'blood_pressure',
      2: 'blood_sugar',
      3: 'heart_rate',
      4: 'temperature',
      5: 'weight',
      6: 'other',
    };

    // 构建data字段
    const data: any = {};
    if (dto.systolic) data.systolic = dto.systolic;
    if (dto.diastolic) data.diastolic = dto.diastolic;
    if (dto.bloodSugar) data.bloodSugar = dto.bloodSugar;
    if (dto.heartRate) data.heartRate = dto.heartRate;
    if (dto.temperature) data.temperature = dto.temperature;
    if (dto.weight) data.weight = dto.weight;

    const record = await this.prisma.healthRecord.create({
      data: {
        userId: BigInt(userId),
        recordType: recordTypeMap[dto.type] || 'other',
        data,
        measureTime: new Date(dto.measuredAt),
        note: dto.notes,
        source: 'manual',
      },
    });

    // 更新用户的健康记录计数
    await this.prisma.user.update({
      where: { id: BigInt(userId) },
      data: { healthRecordCount: { increment: 1 } },
    });

    this.logger.log(`用户 ${userId} 创建了健康记录: ${record.id}`);

    return this.formatHealthRecord(record);
  }

  /**
   * 获取健康记录列表
   */
  async getHealthRecords(
    userId: string,
    type?: number,
    startDate?: string,
    endDate?: string,
    page: number = 1,
    limit: number = 20,
  ) {
    const skip = (page - 1) * limit;
    const where: any = {
      userId: BigInt(userId),
    };

    // 根据type映射recordType
    if (type) {
      const recordTypeMap: Record<number, string> = {
        1: 'blood_pressure',
        2: 'blood_sugar',
        3: 'heart_rate',
        4: 'temperature',
        5: 'weight',
        6: 'other',
      };
      where.recordType = recordTypeMap[type];
    }

    if (startDate && endDate) {
      where.measureTime = {
        gte: new Date(startDate),
        lte: new Date(endDate),
      };
    }

    const [records, total] = await Promise.all([
      this.prisma.healthRecord.findMany({
        where,
        orderBy: { measureTime: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.healthRecord.count({ where }),
    ]);

    return {
      list: records.map((r) => this.formatHealthRecord(r)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * 获取健康记录详情
   */
  async getHealthRecord(userId: string, id: number) {
    const record = await this.prisma.healthRecord.findUnique({
      where: { id: BigInt(id) },
    });

    if (!record) {
      throw new NotFoundException('健康记录不存在');
    }

    if (record.userId.toString() !== userId) {
      throw new ForbiddenException('无权访问此记录');
    }

    return this.formatHealthRecord(record);
  }

  /**
   * 删除健康记录
   */
  async deleteHealthRecord(userId: string, id: number) {
    const record = await this.prisma.healthRecord.findUnique({
      where: { id: BigInt(id) },
    });

    if (!record) {
      throw new NotFoundException('健康记录不存在');
    }

    if (record.userId.toString() !== userId) {
      throw new ForbiddenException('无权删除此记录');
    }

    await this.prisma.healthRecord.delete({
      where: { id: BigInt(id) },
    });

    // 更新用户的健康记录计数
    await this.prisma.user.update({
      where: { id: BigInt(userId) },
      data: { healthRecordCount: { decrement: 1 } },
    });

    this.logger.log(`用户 ${userId} 删除了健康记录: ${id}`);

    return { message: '删除成功' };
  }

  /**
   * 获取健康统计数据
   */
  async getHealthStats(userId: string, days: number = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const records = await this.prisma.healthRecord.findMany({
      where: {
        userId: BigInt(userId),
        measureTime: { gte: startDate },
      },
      orderBy: { measureTime: 'asc' },
    });

    // 按类型分组统计
    const stats = {
      bloodPressure: [] as any[],
      bloodSugar: [] as any[],
      heartRate: [] as any[],
      temperature: [] as any[],
      weight: [] as any[],
    };

    records.forEach((record) => {
      const data = record.data as any;

      switch (record.recordType) {
        case 'blood_pressure': // 血压
          if (data?.systolic && data?.diastolic) {
            stats.bloodPressure.push({
              date: record.measureTime,
              systolic: data.systolic,
              diastolic: data.diastolic,
            });
          }
          break;
        case 'blood_sugar': // 血糖
          if (data?.bloodSugar) {
            stats.bloodSugar.push({
              date: record.measureTime,
              value: data.bloodSugar,
            });
          }
          break;
        case 'heart_rate': // 心率
          if (data?.heartRate) {
            stats.heartRate.push({
              date: record.measureTime,
              value: data.heartRate,
            });
          }
          break;
        case 'temperature': // 体温
          if (data?.temperature) {
            stats.temperature.push({
              date: record.measureTime,
              value: data.temperature,
            });
          }
          break;
        case 'weight': // 体重
          if (data?.weight) {
            stats.weight.push({
              date: record.measureTime,
              value: data.weight,
            });
          }
          break;
      }
    });

    return stats;
  }

  // ==================== 药品管理 ====================

  /**
   * 添加药品
   */
  async createMedicine(userId: string, dto: CreateMedicineDto) {
    const medicine = await this.prisma.medicine.create({
      data: {
        userId: BigInt(userId),
        name: dto.name,
        dosage: dto.dosage || '',
        frequency: dto.frequency || '',
        usage: '', // 用法说明
        note: dto.notes || '',
        startDate: new Date(), // 默认今天开始
      },
    });

    this.logger.log(`用户 ${userId} 添加了药品: ${medicine.id}`);

    return this.formatMedicine(medicine);
  }

  /**
   * 获取药品列表
   */
  async getMedicines(userId: string) {
    const medicines = await this.prisma.medicine.findMany({
      where: {
        userId: BigInt(userId),
        status: 1,
      },
      orderBy: { createdAt: 'desc' },
    });

    return medicines.map((m) => this.formatMedicine(m));
  }

  /**
   * 更新药品
   */
  async updateMedicine(userId: string, id: number, dto: Partial<CreateMedicineDto>) {
    const medicine = await this.prisma.medicine.findUnique({
      where: { id: BigInt(id) },
    });

    if (!medicine || medicine.status === 0) {
      throw new NotFoundException('药品不存在');
    }

    if (medicine.userId.toString() !== userId) {
      throw new ForbiddenException('无权修改此药品');
    }

    const updated = await this.prisma.medicine.update({
      where: { id: BigInt(id) },
      data: dto,
    });

    return this.formatMedicine(updated);
  }

  /**
   * 删除药品
   */
  async deleteMedicine(userId: string, id: number) {
    const medicine = await this.prisma.medicine.findUnique({
      where: { id: BigInt(id) },
    });

    if (!medicine || medicine.status === 0) {
      throw new NotFoundException('药品不存在');
    }

    if (medicine.userId.toString() !== userId) {
      throw new ForbiddenException('无权删除此药品');
    }

    await this.prisma.medicine.update({
      where: { id: BigInt(id) },
      data: { status: 0 }, // 标记为删除
    });

    this.logger.log(`用户 ${userId} 删除了药品: ${id}`);

    return { message: '删除成功' };
  }

  // ==================== 用药记录 ====================

  /**
   * 创建用药记录
   */
  async createMedicineRecord(userId: string, dto: CreateMedicineRecordDto) {
    // 验证药品是否属于当前用户
    const medicine = await this.prisma.medicine.findUnique({
      where: { id: BigInt(dto.medicineId) },
    });

    if (!medicine || medicine.status === 0) {
      throw new NotFoundException('药品不存在');
    }

    if (medicine.userId.toString() !== userId) {
      throw new ForbiddenException('无权操作此药品');
    }

    const record = await this.prisma.medicineRecord.create({
      data: {
        userId: BigInt(userId),
        medicineId: BigInt(dto.medicineId),
        plannedTime: dto.plannedTime ? new Date(dto.plannedTime) : new Date(),
        actualTime: dto.actualTime ? new Date(dto.actualTime) : null,
        status: dto.status !== undefined ? dto.status : 1, // 默认已服用
        note: dto.note,
      },
    });

    this.logger.log(`用户 ${userId} 创建了用药记录: ${record.id}`);

    return this.formatMedicineRecord(record);
  }

  /**
   * 获取用药记录
   */
  async getMedicineRecords(
    userId: string,
    medicineId?: number,
    startDate?: string,
    endDate?: string,
    page: number = 1,
    limit: number = 20,
  ) {
    const skip = (page - 1) * limit;
    const where: any = {
      userId: BigInt(userId),
      deletedAt: null,
    };

    if (medicineId) {
      where.medicineId = BigInt(medicineId);
    }

    if (startDate && endDate) {
      where.plannedTime = {
        gte: new Date(startDate),
        lte: new Date(endDate),
      };
    }

    const [records, total] = await Promise.all([
      this.prisma.medicineRecord.findMany({
        where,
        include: {
          medicine: true,
        },
        orderBy: { plannedTime: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.medicineRecord.count({ where }),
    ]);

    return {
      list: records.map((r) => ({
        ...this.formatMedicineRecord(r),
        medicine: this.formatMedicine(r.medicine),
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * 获取今日用药提醒
   */
  async getTodayReminders(userId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const medicines = await this.prisma.medicine.findMany({
      where: {
        userId: BigInt(userId),
        status: 1, // 启用状态
      },
    });

    const records = await this.prisma.medicineRecord.findMany({
      where: {
        userId: BigInt(userId),
        plannedTime: {
          gte: today,
          lt: tomorrow,
        },
      },
    });

    const takenMedicineIds = new Set(
      records.filter((r) => r.status === 1).map((r) => r.medicineId.toString()),
    );

    return medicines.map((m) => ({
      ...this.formatMedicine(m),
      isTakenToday: takenMedicineIds.has(m.id.toString()),
    }));
  }

  /**
   * 定时任务：每天早上8点检查用药提醒
   */
  @Cron(CronExpression.EVERY_DAY_AT_8AM)
  async checkMedicineReminders() {
    this.logger.log('开始检查用药提醒...');
    
    // TODO: 实现用药提醒推送逻辑
    // 1. 查询所有启用提醒的药品
    // 2. 检查今日是否已服药
    // 3. 发送推送通知给用户
    
    this.logger.log('用药提醒检查完成');
  }

  // ==================== 格式化方法 ====================

  private formatHealthRecord(record: any) {
    // recordType转换为type数字
    const typeMap: Record<string, number> = {
      blood_pressure: 1,
      blood_sugar: 2,
      heart_rate: 3,
      temperature: 4,
      weight: 5,
      other: 6,
    };

    const data = record.data || {};

    return {
      id: record.id.toString(),
      userId: record.userId.toString(),
      type: typeMap[record.recordType] || 6,
      systolic: data.systolic,
      diastolic: data.diastolic,
      bloodSugar: data.bloodSugar,
      heartRate: data.heartRate,
      temperature: data.temperature,
      weight: data.weight,
      notes: record.note,
      measuredAt: record.measureTime,
      createdAt: record.createdAt,
    };
  }

  private formatMedicine(medicine: any) {
    return {
      id: medicine.id.toString(),
      userId: medicine.userId.toString(),
      name: medicine.name,
      specification: medicine.specification,
      manufacturer: medicine.manufacturer,
      dosage: medicine.dosage,
      frequency: medicine.frequency,
      timing: medicine.timing,
      indication: medicine.indication,
      sideEffects: medicine.sideEffects,
      stock: medicine.stock,
      notes: medicine.notes,
      isReminder: medicine.isReminder,
      createdAt: medicine.createdAt,
    };
  }

  private formatMedicineRecord(record: any) {
    return {
      id: record.id.toString(),
      userId: record.userId.toString(),
      medicineId: record.medicineId.toString(),
      takenAt: record.takenAt,
      isTaken: record.isTaken,
      notes: record.notes,
      createdAt: record.createdAt,
    };
  }
}
