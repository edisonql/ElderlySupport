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

  /**
   * 本地"今天"这一天，编码为 UTC 零点。
   *
   * Medicine.startDate / endDate 是 `@db.Date`（纯日期列，Prisma 以 UTC 零点承载）。
   * 服务端时区为 +08 时，若直接存 new Date()，其 UTC 日期会因时差而偏移一天，
   * 于是 `startDate: { lte: 今天 }` 会把当天新建的药品过滤掉，当天完全没有提醒、
   * 要等第二天才生效。这里统一取"本地日历日"并归一到 UTC 零点，与列语义一致。
   */
  private calendarDay(date: Date = new Date()): Date {
    return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  }

  /**
   * 本地自然日区间 [今天零点, 明天零点)，用于 plannedTime 这类真实时间戳。
   */
  private localDayRange(date: Date = new Date()): { start: Date; end: Date } {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    return { start, end };
  }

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
    const data: any = {
      userId: BigInt(userId),
      name: dto.name,
    };
    if (dto.dosage !== undefined) data.dosage = dto.dosage;
    if (dto.frequency !== undefined) data.frequency = dto.frequency;
    if (dto.usage !== undefined) data.usage = dto.usage;
    if (dto.reminderTimes !== undefined) data.reminderTimes = dto.reminderTimes;
    if (dto.startDate !== undefined) data.startDate = this.calendarDay(new Date(dto.startDate));
    if (dto.endDate !== undefined) data.endDate = new Date(dto.endDate);
    if (dto.image !== undefined) data.image = dto.image;
    if (dto.note !== undefined) data.note = dto.note;
    // 默认值：startDate 取当天（纯日期），否则当天新增的药品会被"有效期内"过滤掉
    if (!data.startDate) data.startDate = this.calendarDay();
    if (!data.dosage) data.dosage = '';
    if (!data.frequency) data.frequency = '';

    const medicine = await this.prisma.medicine.create({ data });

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

    const data: any = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.dosage !== undefined) data.dosage = dto.dosage;
    if (dto.frequency !== undefined) data.frequency = dto.frequency;
    if (dto.usage !== undefined) data.usage = dto.usage;
    if (dto.reminderTimes !== undefined) data.reminderTimes = dto.reminderTimes;
    if (dto.startDate !== undefined) data.startDate = this.calendarDay(new Date(dto.startDate));
    if (dto.endDate !== undefined) data.endDate = dto.endDate ? new Date(dto.endDate) : null;
    if (dto.image !== undefined) data.image = dto.image;
    if (dto.note !== undefined) data.note = dto.note;

    const updated = await this.prisma.medicine.update({
      where: { id: BigInt(id) },
      data,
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

    // 计划时间缺省时不能直接用当前时刻：唯一键是精确的 (userId, medicineId, plannedTime)，
    // 定时任务生成的实例记录固定在 08:00:00.000 等整点时刻，用 new Date() 永远匹配不上，
    // upsert 会走 create 分支，导致每次切换都插入一条重复记录。
    // 因此优先复用当天该药品已有的实例记录的计划时间。
    let plannedTime: Date;
    if (dto.plannedTime) {
      plannedTime = new Date(dto.plannedTime);
    } else {
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      const startOfTomorrow = new Date(startOfToday);
      startOfTomorrow.setDate(startOfTomorrow.getDate() + 1);

      const existing = await this.prisma.medicineRecord.findFirst({
        where: {
          userId: BigInt(userId),
          medicineId: BigInt(dto.medicineId),
          plannedTime: { gte: startOfToday, lt: startOfTomorrow },
        },
        orderBy: { plannedTime: 'asc' },
      });
      plannedTime = existing ? existing.plannedTime : new Date();
    }

    const record = await this.prisma.medicineRecord.upsert({
      where: {
        userId_medicineId_plannedTime: {
          userId: BigInt(userId),
          medicineId: BigInt(dto.medicineId),
          plannedTime,
        },
      },
      create: {
        userId: BigInt(userId),
        medicineId: BigInt(dto.medicineId),
        plannedTime,
        actualTime: dto.actualTime ? new Date(dto.actualTime) : null,
        status: dto.status !== undefined ? dto.status : 1,
        note: dto.note,
      },
      update: {
        // 取消打卡时前端会显式传 actualTime: null；必须区分"未传"(undefined，保持不变)
        // 与"传了 null"（清空），否则取消打卡后仍残留旧的打卡时间。
        actualTime:
          dto.actualTime === undefined
            ? undefined
            : dto.actualTime
              ? new Date(dto.actualTime)
              : null,
        status: dto.status !== undefined ? dto.status : undefined,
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
      status: { in: [0, 1, 2] },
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
   *
   * 定时任务（@Cron）只是提前把当天实例落库，不能作为唯一数据源：
   * 新建药品、首次部署、或定时任务未执行时，medicineRecord 里当天没有任何记录，
   * 提醒就会整体为空。因此这里以 Medicine.reminderTimes 为主生成"应有的提醒实例"，
   * 再与已落库的记录按 (medicineId, plannedTime) 合并：已落库的带出真实 status，
   * 未落库的以虚拟实例返回（recordId 为 null），由打卡时 upsert 落库。
   */
  async getTodayReminders(userId: string) {
    const { start: today, end: tomorrow } = this.localDayRange();

    const [records, medicines] = await Promise.all([
      this.prisma.medicineRecord.findMany({
        where: {
          userId: BigInt(userId),
          plannedTime: { gte: today, lt: tomorrow },
        },
        include: { medicine: true },
        orderBy: { plannedTime: 'asc' },
      }),
      this.prisma.medicine.findMany({
        where: {
          userId: BigInt(userId),
          status: 1,
          // startDate/endDate 是纯日期列，按"本地日历日"比较
          startDate: { lte: this.calendarDay() },
          OR: [{ endDate: null }, { endDate: { gte: this.calendarDay() } }],
        },
      }),
    ]);

    // 已落库实例：key = `${medicineId}@${plannedTime.getTime()}`
    const recordMap = new Map<string, (typeof records)[number]>();
    for (const record of records) {
      recordMap.set(
        `${record.medicineId.toString()}@${record.plannedTime.getTime()}`,
        record,
      );
    }

    const result: any[] = [];

    // 1. 先把已落库的记录全部纳入（含定时任务生成的实例）
    //    注意：recordMap 只作为"该实例已落库"的查询表，绝不能在下面删掉，
    //    否则第 2 步的 has() 会全部落空，已落库实例会被当成虚拟实例再推一遍。
    for (const record of records) {
      result.push({
        ...this.formatMedicine(record.medicine),
        recordId: record.id.toString(),
        medicineId: record.medicineId.toString(),
        plannedTime: record.plannedTime,
        actualTime: record.actualTime,
        status: record.status,
        isTakenToday: record.status === 1,
      });
    }

    // 2. 再补齐尚未落库的实例（新加药品当天、定时任务未跑等场景）
    for (const medicine of medicines) {
      let reminderTimes: string[] = ['08:00'];
      try {
        if (typeof medicine.reminderTimes === 'string') {
          reminderTimes = JSON.parse(medicine.reminderTimes);
        } else if (Array.isArray(medicine.reminderTimes)) {
          reminderTimes = medicine.reminderTimes.filter(
            (t): t is string => typeof t === 'string',
          );
        }
      } catch { /* use default */ }

      for (const timeStr of reminderTimes) {
        const [hours, minutes] = timeStr.split(':').map(Number);
        if (
          !Number.isInteger(hours) || !Number.isInteger(minutes) ||
          hours < 0 || hours > 23 || minutes < 0 || minutes > 59
        ) {
          continue;
        }

        const plannedTime = new Date(today);
        plannedTime.setHours(hours, minutes, 0, 0);

        if (recordMap.has(`${medicine.id.toString()}@${plannedTime.getTime()}`)) {
          continue;
        }

        result.push({
          ...this.formatMedicine(medicine),
          recordId: null,
          medicineId: medicine.id.toString(),
          plannedTime,
          actualTime: null,
          status: 0,
          isTakenToday: false,
        });
      }
    }

    result.sort(
      (a, b) => new Date(a.plannedTime).getTime() - new Date(b.plannedTime).getTime(),
    );
    return result;
  }

  /**
   * 定时任务：每天早上8点检查用药提醒
   */
  // 显式指定时区：容器默认 UTC，不指定会落在北京时间 16:00
  @Cron(CronExpression.EVERY_DAY_AT_8AM, { timeZone: 'Asia/Shanghai' })
  async checkMedicineReminders() {
    this.logger.log('开始检查用药提醒...');

    const { start: today } = this.localDayRange();

    // 1. 查询所有启用提醒的药品（未过期）
    const medicines = await this.prisma.medicine.findMany({
      where: {
        status: 1,
        startDate: { lte: this.calendarDay() },
        OR: [{ endDate: null }, { endDate: { gte: this.calendarDay() } }],
      },
    });

    if (medicines.length === 0) {
      this.logger.log('无需提醒：无有效期内的药品');
      return;
    }

    // 2. 按用户分组
    const userMedicineMap = new Map<string, typeof medicines>();
    for (const m of medicines) {
      const uid = m.userId.toString();
      if (!userMedicineMap.has(uid)) {
        userMedicineMap.set(uid, []);
      }
      userMedicineMap.get(uid)!.push(m);
    }

    // 3. 按提醒实例创建今日用药记录；唯一约束保证定时任务重复执行幂等
    for (const [userId, userMedicines] of userMedicineMap) {
      let createdCount = 0;

      for (const medicine of userMedicines) {
        let reminderTimes: string[] = ['08:00'];
        try {
          if (typeof medicine.reminderTimes === 'string') {
            reminderTimes = JSON.parse(medicine.reminderTimes);
          } else if (Array.isArray(medicine.reminderTimes)) {
            reminderTimes = medicine.reminderTimes.filter(
              (t): t is string => typeof t === 'string',
            );
          }
        } catch { /* use default */ }

        for (const timeStr of reminderTimes) {
          const [hours, minutes] = timeStr.split(':').map(Number);
          if (!Number.isInteger(hours) || !Number.isInteger(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
            continue;
          }

          const plannedTime = new Date(today);
          plannedTime.setHours(hours, minutes, 0, 0);

          const result = await this.prisma.medicineRecord.createMany({
            data: {
              userId: BigInt(userId),
              medicineId: medicine.id,
              plannedTime,
              status: 0,
            },
            skipDuplicates: true,
          });
          createdCount += result.count;
        }
      }

      this.logger.log(`用户 ${userId}: 已创建 ${createdCount} 条今日用药记录`);
    }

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
    let reminderTimes: string[] | undefined;
    try {
      if (typeof medicine.reminderTimes === 'string') {
        reminderTimes = JSON.parse(medicine.reminderTimes);
      } else if (Array.isArray(medicine.reminderTimes)) {
        reminderTimes = medicine.reminderTimes;
      }
    } catch { /* ignore */ }

    return {
      id: medicine.id.toString(),
      userId: medicine.userId.toString(),
      name: medicine.name,
      dosage: medicine.dosage,
      frequency: medicine.frequency,
      usage: medicine.usage,
      reminderTimes,
      startDate: medicine.startDate,
      endDate: medicine.endDate,
      note: medicine.note,
      image: medicine.image,
      status: medicine.status,
      createdAt: medicine.createdAt,
    };
  }

  private formatMedicineRecord(record: any) {
    return {
      id: record.id.toString(),
      userId: record.userId.toString(),
      medicineId: record.medicineId.toString(),
      plannedTime: record.plannedTime,
      actualTime: record.actualTime,
      status: record.status,
      note: record.note,
      createdAt: record.createdAt,
    };
  }
}
