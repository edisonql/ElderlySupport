import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { QueryActivityDto } from './dto/query-activity.dto';

@Injectable()
export class ActivitiesService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 获取活动列表
   */
  async findAll(query: QueryActivityDto, currentUserId?: string) {
    const page = query.page ?? 1;
    const pageSize = Math.min(query.pageSize ?? 10, 50);
    const skip = (page - 1) * pageSize;

    const where: any = { status: 1 };

    if (query.groupId != null) {
      where.groupId = BigInt(query.groupId);
    }

    if (query.status !== undefined) {
      where.status = query.status;
    }

    const [activities, total] = await Promise.all([
      this.prisma.activity.findMany({
        where,
        orderBy: { startTime: 'asc' },
        skip,
        take: pageSize,
      }),
      this.prisma.activity.count({ where }),
    ]);

    let joinedActivityIds: Set<string> = new Set();
    if (currentUserId) {
      const myParticipants = await this.prisma.activityParticipant.findMany({
        where: {
          userId: BigInt(currentUserId),
          activityId: { in: activities.map((a) => a.id) },
          status: { in: [0, 1] },
        },
        select: { activityId: true },
      });
      joinedActivityIds = new Set(myParticipants.map((p) => p.activityId.toString()));
    }

    const list = activities.map((a) => ({
      id: a.id.toString(),
      groupId: a.groupId.toString(),
      title: a.title,
      description: a.description,
      coverImage: a.coverImage,
      startTime: a.startTime,
      endTime: a.endTime,
      location: a.location,
      maxParticipants: a.maxParticipants,
      participantCount: a.participantCount,
      isFree: a.isFree,
      fee: a.fee ? Number(a.fee) : null,
      status: a.status,
      isJoined: joinedActivityIds.has(a.id.toString()),
    }));

    return {
      list,
      total,
      page,
      pageSize,
    };
  }

  /**
   * 获取活动详情
   */
  async findOne(id: string, currentUserId?: string) {
    const activityId = BigInt(id);
    const activity = await this.prisma.activity.findFirst({
      where: { id: activityId, status: 1 },
      include: {
        group: {
          select: { id: true, name: true, coverImage: true },
        },
      },
    });

    if (!activity) {
      throw new NotFoundException('活动不存在');
    }

    let isJoined = false;
    if (currentUserId) {
      const participant = await this.prisma.activityParticipant.findUnique({
        where: {
          activityId_userId: {
            activityId,
            userId: BigInt(currentUserId),
          },
        },
      });
      isJoined = !!participant && participant.status !== 2;
    }

    return {
      id: activity.id.toString(),
      groupId: activity.groupId.toString(),
      group: activity.group
        ? {
            id: activity.group.id.toString(),
            name: activity.group.name,
            coverImage: activity.group.coverImage,
          }
        : null,
      title: activity.title,
      description: activity.description,
      coverImage: activity.coverImage,
      startTime: activity.startTime,
      endTime: activity.endTime,
      location: activity.location,
      longitude: activity.longitude ? Number(activity.longitude) : null,
      latitude: activity.latitude ? Number(activity.latitude) : null,
      maxParticipants: activity.maxParticipants,
      participantCount: activity.participantCount,
      needApprove: activity.needApprove,
      isFree: activity.isFree,
      fee: activity.fee ? Number(activity.fee) : null,
      status: activity.status,
      isJoined,
    };
  }

  /**
   * 报名活动
   */
  async join(activityId: string, userId: string) {
    const aid = BigInt(activityId);
    const uid = BigInt(userId);

    const activity = await this.prisma.activity.findFirst({
      where: { id: aid, status: 1 },
    });

    if (!activity) {
      throw new NotFoundException('活动不存在');
    }

    if (
      activity.maxParticipants &&
      activity.participantCount >= activity.maxParticipants
    ) {
      throw new BadRequestException('活动人数已满');
    }

    const existing = await this.prisma.activityParticipant.findUnique({
      where: {
        activityId_userId: { activityId: aid, userId: uid },
      },
    });

    if (existing) {
      if (existing.status === 0 || existing.status === 1) {
        throw new ConflictException('您已报名该活动');
      }
      if (existing.status === 2) {
        throw new BadRequestException('您已取消报名，无法重新报名');
      }
    }

    await this.prisma.activityParticipant.upsert({
      where: {
        activityId_userId: { activityId: aid, userId: uid },
      },
      create: {
        activityId: aid,
        userId: uid,
        status: 0,
      },
      update: {
        status: 0,
      },
    });

    await this.prisma.activity.update({
      where: { id: aid },
      data: { participantCount: { increment: 1 } },
    });

    return { message: '报名成功' };
  }
}
