import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { GroupPost, GroupPostDocument } from '../schemas/group-post.schema';
import { GroupPostComment, GroupPostCommentDocument } from '../schemas/group-post-comment.schema';
import { CreateGroupPostDto } from '../dto/create-group-post.dto';
import { QueryGroupPostDto } from '../dto/query-group-post.dto';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class GroupPostsService {
  constructor(
    @InjectModel(GroupPost.name) private groupPostModel: Model<GroupPostDocument>,
    @InjectModel(GroupPostComment.name)
    private groupPostCommentModel: Model<GroupPostCommentDocument>,
    private prisma: PrismaService,
  ) {}

  /**
   * 发布小组动态
   */
  async create(groupId: string, userId: string, dto: CreateGroupPostDto) {
    const gid = BigInt(groupId);
    const uid = BigInt(userId);

    const member = await this.prisma.groupMember.findUnique({
      where: {
        groupId_userId: { groupId: gid, userId: uid },
      },
    });

    if (!member || member.status !== 1) {
      throw new ForbiddenException('您不是小组成员，无法发布动态');
    }

    const post = new this.groupPostModel({
      groupId,
      userId,
      content: dto.content,
      images: dto.images || [],
      video: dto.video,
      topics: dto.topics || [],
      status: 1,
    });

    const saved = await post.save();

    await this.prisma.group.update({
      where: { id: gid },
      data: { postCount: { increment: 1 } },
    });

    return {
      id: saved._id.toString(),
    };
  }

  /**
   * 获取小组动态列表
   */
  async findAll(groupId: string, query: QueryGroupPostDto) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 50);
    const skip = (page - 1) * limit;

    const [posts, total] = await Promise.all([
      this.groupPostModel
        .find({ groupId, status: 1 })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.groupPostModel.countDocuments({ groupId, status: 1 }).exec(),
    ]);

    const userIds = [...new Set(posts.map((p) => p.userId))];
    const users = await this.prisma.user.findMany({
      where: { id: { in: userIds.map((id) => BigInt(id)) } },
      select: { id: true, nickname: true, avatar: true },
    });
    const userMap = new Map(users.map((u) => [u.id.toString(), u]));

    const list = posts.map((p) => ({
      id: (p as any)._id.toString(),
      groupId: p.groupId,
      userId: p.userId,
      content: p.content,
      images: p.images || [],
      video: p.video,
      topics: p.topics || [],
      viewCount: p.viewCount || 0,
      likeCount: p.likeCount || 0,
      commentCount: p.commentCount || 0,
      createdAt: (p as any).createdAt,
      author: userMap.get(p.userId)
        ? {
            id: userMap.get(p.userId)!.id.toString(),
            nickname: userMap.get(p.userId)!.nickname,
            avatar: userMap.get(p.userId)!.avatar,
          }
        : null,
    }));

    return {
      list,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * 点赞动态
   */
  async like(groupId: string, postId: string, userId: string) {
    const post = await this.groupPostModel.findById(postId).exec();

    if (!post || post.status !== 1) {
      throw new NotFoundException('动态不存在');
    }

    if (post.groupId !== groupId) {
      throw new NotFoundException('动态不存在');
    }

    await this.groupPostModel.findByIdAndUpdate(postId, {
      $inc: { likeCount: 1 },
    });

    return { message: '点赞成功' };
  }

  /**
   * 获取动态评论列表
   */
  async getComments(groupId: string, postId: string, query: { page?: number; limit?: number }) {
    const post = await this.groupPostModel.findById(postId).exec();
    if (!post || post.status !== 1 || post.groupId !== groupId) {
      throw new NotFoundException('动态不存在');
    }

    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 50);
    const skip = (page - 1) * limit;

    const filter: any = { postId, status: 1 };
    filter.$or = [{ parentId: null }, { parentId: { $exists: false } }];

    const [comments, total] = await Promise.all([
      this.groupPostCommentModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.groupPostCommentModel.countDocuments(filter).exec(),
    ]);

    const userIds = [...new Set(comments.map((c) => c.userId))];
    const users = await this.prisma.user.findMany({
      where: { id: { in: userIds.map((id) => BigInt(id)) } },
      select: { id: true, nickname: true, avatar: true },
    });
    const userMap = new Map(users.map((u) => [u.id.toString(), u]));

    const list = comments.map((c) => ({
      id: (c as any)._id.toString(),
      content: c.content,
      likeCount: c.likeCount || 0,
      createdAt: (c as any).createdAt,
      author: userMap.get(c.userId)
        ? {
            id: userMap.get(c.userId)!.id.toString(),
            nickname: userMap.get(c.userId)!.nickname,
            avatar: userMap.get(c.userId)!.avatar,
          }
        : null,
    }));

    return { list, total, page, limit };
  }

  /**
   * 创建评论
   */
  async createComment(
    groupId: string,
    postId: string,
    userId: string,
    content: string,
    parentId?: string,
  ) {
    const post = await this.groupPostModel.findById(postId).exec();
    if (!post || post.status !== 1 || post.groupId !== groupId) {
      throw new NotFoundException('动态不存在');
    }

    const gid = BigInt(groupId);
    const uid = BigInt(userId);
    const member = await this.prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId: gid, userId: uid } },
    });
    if (!member || member.status !== 1) {
      throw new ForbiddenException('您不是小组成员');
    }

    const comment = new this.groupPostCommentModel({
      postId,
      userId,
      content,
      parentId,
      status: 1,
    });
    await comment.save();

    await this.groupPostModel.findByIdAndUpdate(postId, {
      $inc: { commentCount: 1 },
    });

    return {
      id: comment._id.toString(),
      message: '评论成功',
    };
  }
}
