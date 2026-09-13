import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { QueryGroupDto } from './dto/query-group.dto';
import { JoinGroupDto } from './dto/join-group.dto';

@Injectable()
export class GroupsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 获取小组列表
   */
  async findAll(query: QueryGroupDto, currentUserId?: string) {
    const page = query.page ?? 1;
    const pageSize = Math.min(query.pageSize ?? 10, 50);
    const skip = (page - 1) * pageSize;

    const where: any = { status: 1 };

    // 关键词搜索（PostgreSQL 支持 contains）
    if (query.keyword?.trim()) {
      const kw = query.keyword.trim();
      where.OR = [
        { name: { contains: kw } },
        { description: { contains: kw } },
      ];
    }

    // 城市筛选
    if (query.city?.trim()) {
      where.city = { contains: query.city.trim() };
    }

    // 分类筛选
    if (query.category?.trim()) {
      where.category = query.category.trim();
    }

    // Tab 逻辑
    if (query.tab === 'mine') {
      if (!currentUserId) {
        return {
          list: [],
          total: 0,
          page,
          pageSize,
        };
      }
      const myMemberships = await this.prisma.groupMember.findMany({
        where: {
          userId: BigInt(currentUserId),
          status: 1,
        },
        select: { groupId: true },
      });
      const groupIds = myMemberships.map((m) => m.groupId);
      if (groupIds.length === 0) {
        return {
          list: [],
          total: 0,
          page,
          pageSize,
        };
      }
      where.id = { in: groupIds };
    }

    const orderBy: any =
      query.tab === 'recommend' || !query.tab
        ? [{ memberCount: 'desc' as const }, { activityCount: 'desc' as const }]
        : query.tab === 'nearby'
          ? [{ city: 'asc' as const }, { memberCount: 'desc' as const }]
          : [{ memberCount: 'desc' as const }];

    const [groups, total] = await Promise.all([
      this.prisma.group.findMany({
        where,
        orderBy,
        skip,
        take: pageSize,
        include: {
          members: {
            where: { status: 1 },
            take: 1,
          },
        },
      }),
      this.prisma.group.count({ where }),
    ]);

    // 获取创建者信息
    const creatorIds = [...new Set(groups.map((g) => g.creatorId))];
    const creators = await this.prisma.user.findMany({
      where: { id: { in: creatorIds } },
      select: { id: true, nickname: true, avatar: true },
    });
    const creatorMap = new Map(creators.map((c) => [c.id.toString(), c]));

    // 检查当前用户是否已加入
    let joinedGroupIds: Set<string> = new Set();
    if (currentUserId) {
      const myMembers = await this.prisma.groupMember.findMany({
        where: {
          userId: BigInt(currentUserId),
          groupId: { in: groups.map((g) => g.id) },
          status: { in: [0, 1] },
        },
        select: { groupId: true },
      });
      joinedGroupIds = new Set(myMembers.map((m) => m.groupId.toString()));
    }

    const list = groups.map((g) => {
      const creator = creatorMap.get(g.creatorId.toString());
      return {
        id: g.id.toString(),
        name: g.name,
        description: g.description,
        coverImage: g.coverImage,
        category: g.category,
        city: g.city,
        district: g.district,
        address: g.address,
        tags: (g.tags as string[]) || [],
        memberCount: g.memberCount,
        postCount: g.postCount,
        activityCount: g.activityCount,
        creator: creator
          ? {
              id: creator.id.toString(),
              nickname: creator.nickname,
              avatar: creator.avatar,
            }
          : null,
        isJoined: joinedGroupIds.has(g.id.toString()),
        needApprove: g.needApprove,
      };
    });

    return {
      list,
      total,
      page,
      pageSize,
    };
  }

  /**
   * 获取小组详情
   */
  async findOne(id: string, currentUserId?: string) {
    const groupId = BigInt(id);
    const group = await this.prisma.group.findFirst({
      where: { id: groupId, status: 1 },
      include: {
        activities: {
          where: { status: 1 },
          orderBy: { startTime: 'desc' },
          take: 5,
        },
      },
    });

    if (!group) {
      throw new NotFoundException('小组不存在');
    }

    const creator = await this.prisma.user.findUnique({
      where: { id: group.creatorId },
      select: { id: true, nickname: true, avatar: true, phone: true },
    });

    let isJoined = false;
    let myRole: number | null = null;
    const joinedActivityIds = new Set<string>();
    if (currentUserId) {
      const member = await this.prisma.groupMember.findUnique({
        where: {
          groupId_userId: {
            groupId,
            userId: BigInt(currentUserId),
          },
        },
      });
      if (member && member.status === 1) {
        isJoined = true;
        myRole = member.role;
      }
      const myParticipants = await this.prisma.activityParticipant.findMany({
        where: {
          userId: BigInt(currentUserId),
          activityId: { in: group.activities.map((a) => a.id) },
          status: { in: [0, 1] },
        },
        select: { activityId: true },
      });
      myParticipants.forEach((p) => joinedActivityIds.add(p.activityId.toString()));
    }

    const recentActivities = group.activities.map((a) => ({
      id: a.id.toString(),
      title: a.title,
      startTime: a.startTime,
      endTime: a.endTime,
      location: a.location,
      participantCount: a.participantCount,
      maxParticipants: a.maxParticipants,
      status: a.status,
      isJoined: joinedActivityIds.has(a.id.toString()),
    }));

    return {
      id: group.id.toString(),
      name: group.name,
      description: group.description,
      coverImage: group.coverImage,
      category: group.category,
      memberCount: group.memberCount,
      postCount: group.postCount,
      activityCount: group.activityCount,
      province: group.province,
      city: group.city,
      district: group.district,
      address: group.address,
      tags: (group.tags as string[]) || [],
      needApprove: group.needApprove,
      creator: creator
        ? {
            id: creator.id.toString(),
            nickname: creator.nickname,
            avatar: creator.avatar,
          }
        : null,
      isJoined,
      myRole,
      recentActivities,
    };
  }

  /**
   * 加入小组
   */
  async join(groupId: string, userId: string, dto?: JoinGroupDto) {
    const gid = BigInt(groupId);
    const uid = BigInt(userId);

    const group = await this.prisma.group.findFirst({
      where: { id: gid, status: 1 },
    });

    if (!group) {
      throw new NotFoundException('小组不存在');
    }

    if (group.memberCount >= group.maxMembers) {
      throw new BadRequestException('小组人数已满');
    }

    const existing = await this.prisma.groupMember.findUnique({
      where: {
        groupId_userId: { groupId: gid, userId: uid },
      },
    });

    if (existing) {
      if (existing.status === 1) {
        throw new ConflictException('您已是小组成员');
      }
      if (existing.status === 0) {
        throw new ConflictException('您的申请正在审核中');
      }
      if (existing.status === 2) {
        throw new BadRequestException('您的申请已被拒绝');
      }
      if (existing.status === 3) {
        // 重新申请
        await this.prisma.groupMember.update({
          where: { id: existing.id },
          data: {
            status: 0,
            applyReason: dto?.applyReason,
            joinedAt: null,
          },
        });
        return {
          status: 0,
          message: '申请已提交，等待审核',
        };
      }
    }

    const needApprove = group.needApprove;
    const memberStatus = needApprove ? 0 : 1;
    const joinedAt = needApprove ? null : new Date();

    await this.prisma.groupMember.upsert({
      where: {
        groupId_userId: { groupId: gid, userId: uid },
      },
      create: {
        groupId: gid,
        userId: uid,
        role: 1,
        status: memberStatus,
        applyReason: dto?.applyReason,
        joinedAt,
      },
      update: {
        status: memberStatus,
        applyReason: dto?.applyReason,
        joinedAt,
      },
    });

    if (!needApprove) {
      await this.prisma.group.update({
        where: { id: gid },
        data: { memberCount: { increment: 1 } },
      });
    }

    return {
      status: memberStatus,
      message: needApprove ? '申请已提交，等待审核' : '加入成功',
    };
  }

  /**
   * 获取待审核的加入申请列表（组长/管理员）
   */
  async getJoinRequests(groupId: string, userId: string) {
    const gid = BigInt(groupId);
    const uid = BigInt(userId);

    const group = await this.prisma.group.findFirst({
      where: { id: gid, status: 1 },
    });

    if (!group) {
      throw new NotFoundException('小组不存在');
    }

    await this.assertManager(gid, uid);

    const requests = await this.prisma.groupMember.findMany({
      where: { groupId: gid, status: 0 },
      include: {
        user: {
          select: { id: true, nickname: true, avatar: true, phone: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return requests.map((r) => ({
      id: r.id.toString(),
      userId: r.userId.toString(),
      nickname: r.user.nickname,
      avatar: r.user.avatar,
      phone: r.user.phone,
      applyReason: r.applyReason,
      createdAt: r.createdAt,
    }));
  }

  /**
   * 通过用户的加入申请
   */
  async approveJoinRequest(groupId: string, memberUserId: string, userId: string) {
    const gid = BigInt(groupId);
    const uid = BigInt(userId);
    const targetUid = BigInt(memberUserId);

    const group = await this.prisma.group.findFirst({
      where: { id: gid, status: 1 },
    });

    if (!group) {
      throw new NotFoundException('小组不存在');
    }

    await this.assertManager(gid, uid);

    const member = await this.prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId: gid, userId: targetUid } },
    });

    if (!member || member.status !== 0) {
      throw new BadRequestException('没有待审核的申请');
    }

    await this.prisma.$transaction([
      this.prisma.groupMember.update({
        where: { id: member.id },
        data: { status: 1, joinedAt: new Date() },
      }),
      this.prisma.group.update({
        where: { id: gid },
        data: { memberCount: { increment: 1 } },
      }),
    ]);

    return { message: '已通过申请' };
  }

  /**
   * 拒绝用户的加入申请
   */
  async rejectJoinRequest(groupId: string, memberUserId: string, userId: string) {
    const gid = BigInt(groupId);
    const uid = BigInt(userId);
    const targetUid = BigInt(memberUserId);

    const group = await this.prisma.group.findFirst({
      where: { id: gid, status: 1 },
    });

    if (!group) {
      throw new NotFoundException('小组不存在');
    }

    await this.assertManager(gid, uid);

    const member = await this.prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId: gid, userId: targetUid } },
    });

    if (!member || member.status !== 0) {
      throw new BadRequestException('没有待审核的申请');
    }

    await this.prisma.groupMember.update({
      where: { id: member.id },
      data: { status: 2 },
    });

    return { message: '已拒绝申请' };
  }

  /**
   * 获取小组成员列表
   */
  async getMembers(id: string) {
    const groupId = BigInt(id);

    const members = await this.prisma.groupMember.findMany({
      where: { groupId, status: 1 },
      include: {
        user: {
          select: { id: true, nickname: true, avatar: true },
        },
      },
      orderBy: [{ role: 'desc' }, { joinedAt: 'asc' }],
    });

    return members.map((m) => ({
      id: m.id.toString(),
      userId: m.userId.toString(),
      nickname: m.user.nickname,
      avatar: m.user.avatar,
      role: m.role,
      roleLabel: m.role === 3 ? '组长' : m.role === 2 ? '管理员' : '普通成员',
      joinedAt: m.joinedAt,
    }));
  }

  /**
   * 校验当前用户是否为小组组长或管理员
   */
  private async assertManager(groupId: bigint, userId: bigint) {
    const member = await this.prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });

    const group = await this.prisma.group.findUnique({ where: { id: groupId } });
    const isCreator = group && group.creatorId === userId;

    if (!isCreator && (!member || member.role < 2 || member.status !== 1)) {
      throw new ForbiddenException('无权限执行此操作');
    }
  }
}
