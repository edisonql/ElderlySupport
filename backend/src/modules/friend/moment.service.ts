import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class MomentService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 动态列表（公开，可传当前用户判断是否已点赞）
   */
  async findAll(page: number = 1, pageSize: number = 10, currentUserId?: string) {
    const skip = (page - 1) * pageSize;
    const where = { status: 1 };

    const [moments, total] = await Promise.all([
      this.prisma.moment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
        include: {
          user: {
            select: { id: true, nickname: true, avatar: true },
          },
          likes: currentUserId
            ? { where: { userId: BigInt(currentUserId) }, select: { id: true } }
            : false,
        },
      }),
      this.prisma.moment.count({ where }),
    ]);

    const myLikedMomentIds = new Set<string>();
    if (currentUserId) {
      const myLikes = await this.prisma.momentLike.findMany({
        where: {
          userId: BigInt(currentUserId),
          momentId: { in: moments.map((m) => m.id) },
        },
        select: { momentId: true },
      });
      myLikes.forEach((l) => myLikedMomentIds.add(l.momentId.toString()));
    }

    const list = moments.map((m) => ({
      id: m.id.toString(),
      userId: m.userId.toString(),
      content: m.content,
      images: (m.images as string[]) || [],
      likeCount: m.likeCount,
      commentCount: m.commentCount,
      createdAt: m.createdAt,
      user: {
        id: m.user.id.toString(),
        nickname: m.user.nickname,
        avatar: m.user.avatar,
      },
      isLiked: myLikedMomentIds.has(m.id.toString()),
    }));

    return { list, total, page, pageSize };
  }

  /**
   * 我的动态列表
   */
  async findMine(userId: string, page: number = 1, pageSize: number = 10) {
    const uid = BigInt(userId);
    const where = { userId: uid, status: 1 };

    const [moments, total] = await Promise.all([
      this.prisma.moment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          user: {
            select: { id: true, nickname: true, avatar: true },
          },
        },
      }),
      this.prisma.moment.count({ where }),
    ]);

    const myLikedMomentIds = new Set<string>();
    const myLikes = await this.prisma.momentLike.findMany({
      where: {
        userId: uid,
        momentId: { in: moments.map((m) => m.id) },
      },
      select: { momentId: true },
    });
    myLikes.forEach((l) => myLikedMomentIds.add(l.momentId.toString()));

    const list = moments.map((m) => ({
      id: m.id.toString(),
      userId: m.userId.toString(),
      content: m.content,
      images: (m.images as string[]) || [],
      likeCount: m.likeCount,
      commentCount: m.commentCount,
      createdAt: m.createdAt,
      user: {
        id: m.user.id.toString(),
        nickname: m.user.nickname,
        avatar: m.user.avatar,
      },
      isLiked: myLikedMomentIds.has(m.id.toString()),
    }));

    return { list, total, page, pageSize };
  }

  /**
   * 发布动态
   */
  async create(userId: string, content: string, images?: string[]) {
    const moment = await this.prisma.moment.create({
      data: {
        userId: BigInt(userId),
        content,
        images: images && images.length ? images : undefined,
      },
      include: {
        user: {
          select: { id: true, nickname: true, avatar: true },
        },
      },
    });

    return {
      id: moment.id.toString(),
      userId: moment.userId.toString(),
      content: moment.content,
      images: (moment.images as string[]) || [],
      createdAt: moment.createdAt,
      user: {
        id: moment.user.id.toString(),
        nickname: moment.user.nickname,
        avatar: moment.user.avatar,
      },
    };
  }

  /**
   * 点赞动态
   */
  async like(momentId: string, userId: string) {
    const mid = BigInt(momentId);
    const uid = BigInt(userId);

    const moment = await this.prisma.moment.findFirst({
      where: { id: mid, status: 1 },
    });
    if (!moment) {
      throw new NotFoundException('动态不存在');
    }

    const existing = await this.prisma.momentLike.findUnique({
      where: { userId_momentId: { userId: uid, momentId: mid } },
    });
    if (existing) {
      throw new BadRequestException('您已点过赞');
    }

    await this.prisma.$transaction([
      this.prisma.momentLike.create({
        data: { userId: uid, momentId: mid },
      }),
      this.prisma.moment.update({
        where: { id: mid },
        data: { likeCount: { increment: 1 } },
      }),
    ]);

    return { message: '点赞成功' };
  }

  /**
   * 取消点赞
   */
  async unlike(momentId: string, userId: string) {
    const mid = BigInt(momentId);
    const uid = BigInt(userId);

    const existing = await this.prisma.momentLike.findUnique({
      where: { userId_momentId: { userId: uid, momentId: mid } },
    });
    if (!existing) {
      throw new BadRequestException('您还未点赞');
    }

    await this.prisma.$transaction([
      this.prisma.momentLike.delete({
        where: { userId_momentId: { userId: uid, momentId: mid } },
      }),
      this.prisma.moment.update({
        where: { id: mid },
        data: { likeCount: { decrement: 1 } },
      }),
    ]);

    return { message: '已取消点赞' };
  }

  /**
   * 动态评论列表
   */
  async getComments(momentId: string, page: number = 1, pageSize: number = 20) {
    const mid = BigInt(momentId);

    const moment = await this.prisma.moment.findFirst({
      where: { id: mid, status: 1 },
    });
    if (!moment) {
      throw new NotFoundException('动态不存在');
    }

    const where = { momentId: mid, status: 1 };
    const [comments, total] = await Promise.all([
      this.prisma.momentComment.findMany({
        where,
        orderBy: { createdAt: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          user: {
            select: { id: true, nickname: true, avatar: true },
          },
        },
      }),
      this.prisma.momentComment.count({ where }),
    ]);

    const list = comments.map((c) => ({
      id: c.id.toString(),
      momentId: c.momentId.toString(),
      userId: c.userId.toString(),
      content: c.content,
      parentId: c.parentId ? c.parentId.toString() : null,
      createdAt: c.createdAt,
      user: {
        id: c.user.id.toString(),
        nickname: c.user.nickname,
        avatar: c.user.avatar,
      },
    }));

    return { list, total, page, pageSize };
  }

  /**
   * 发表评论
   */
  async createComment(momentId: string, userId: string, content: string, parentId?: string) {
    const mid = BigInt(momentId);
    const uid = BigInt(userId);

    const moment = await this.prisma.moment.findFirst({
      where: { id: mid, status: 1 },
    });
    if (!moment) {
      throw new NotFoundException('动态不存在');
    }

    let parent: bigint | undefined;
    if (parentId) {
      parent = BigInt(parentId);
      const parentComment = await this.prisma.momentComment.findFirst({
        where: { id: parent, momentId: mid, status: 1 },
      });
      if (!parentComment) {
        throw new BadRequestException('回复的评论不存在');
      }
    }

    const comment = await this.prisma.$transaction(async (tx) => {
      const created = await tx.momentComment.create({
        data: {
          momentId: mid,
          userId: uid,
          content,
          parentId: parent,
        },
        include: {
          user: {
            select: { id: true, nickname: true, avatar: true },
          },
        },
      });

      await tx.moment.update({
        where: { id: mid },
        data: { commentCount: { increment: 1 } },
      });

      return created;
    });

    return {
      message: '评论成功',
      id: comment.id.toString(),
      momentId: comment.momentId.toString(),
      userId: comment.userId.toString(),
      content: comment.content,
      parentId: comment.parentId ? comment.parentId.toString() : null,
      createdAt: comment.createdAt,
      user: {
        id: comment.user.id.toString(),
        nickname: comment.user.nickname,
        avatar: comment.user.avatar,
      },
    };
  }
}