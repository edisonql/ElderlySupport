import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Story, StoryDocument } from './schemas/story.schema';
import { Comment, CommentDocument } from './schemas/comment.schema';
import { Like, LikeDocument } from './schemas/like.schema';
import { CreateStoryDto } from './dto/create-story.dto';
import { UpdateStoryDto } from './dto/update-story.dto';
import { QueryStoryDto } from './dto/query-story.dto';
import { CreateCommentDto } from './dto/create-comment.dto';
import { QueryCommentDto } from './dto/query-comment.dto';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * 故事服务
 * 处理人生故事的业务逻辑
 */
@Injectable()
export class StoryService {
  private readonly logger = new Logger(StoryService.name);

  constructor(
    @InjectModel(Story.name) private storyModel: Model<StoryDocument>,
    @InjectModel(Comment.name) private commentModel: Model<CommentDocument>,
    @InjectModel(Like.name) private likeModel: Model<LikeDocument>,
    private prisma: PrismaService,
  ) {}

  /**
   * 创建故事
   */
  async create(userId: string, dto: CreateStoryDto) {
    const story = new this.storyModel({
      userId,
      title: dto.title,
      content: dto.content,
      type: dto.type || 1,
      images: dto.images || [],
      audioUrl: dto.audioUrl,
      videoUrl: dto.videoUrl,
      tags: dto.tags || [],
      privacy: dto.privacy || 1,
      status: 1,
      publishedAt: new Date(),
    });

    const savedStory = await story.save();

    // 更新用户的故事计数
    await this.prisma.user.update({
      where: { id: BigInt(userId) },
      data: { storyCount: { increment: 1 } },
    });

    this.logger.log(`用户 ${userId} 创建了故事: ${savedStory._id}`);

    return this.formatStory(savedStory);
  }

  /**
   * 查询故事列表
   */
  async findAll(query: QueryStoryDto, currentUserId?: string) {
    const { page = 1, limit = 10, userId, tag, privacy } = query;
    const skip = (page - 1) * limit;

    const filter: any = { status: 1 };

    // 按用户筛选
    if (userId) {
      filter.userId = userId;
    }

    // 按标签筛选
    if (tag) {
      filter.tags = tag;
    }

    // 按隐私设置筛选
    if (privacy) {
      filter.privacy = privacy;
    } else {
      // 如果不是查看自己的故事，只显示公开的
      if (!userId || userId !== currentUserId) {
        filter.privacy = 1;
      }
    }

    const [stories, total] = await Promise.all([
      this.storyModel
        .find(filter)
        .sort({ publishedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.storyModel.countDocuments(filter).exec(),
    ]);

    // 获取用户信息
    const userIds = [...new Set(stories.map((s) => s.userId))];
    const users = await this.prisma.user.findMany({
      where: { id: { in: userIds.map((id) => BigInt(id)) } },
      select: {
        id: true,
        nickname: true,
        avatar: true,
        role: true,
      },
    });

    const userMap = new Map(users.map((u) => [
      u.id.toString(),
      {
        id: u.id.toString(),
        nickname: u.nickname,
        avatar: u.avatar,
        role: u.role,
      },
    ]));

    const formattedStories = stories.map((story) => ({
      ...this.formatStory(story),
      author: userMap.get(story.userId) || null,
    }));

    return {
      list: formattedStories,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * 获取故事详情
   */
  async findOne(id: string, userId?: string) {
    const story = await this.storyModel.findById(id).lean().exec();

    if (!story || story.status !== 1) {
      throw new NotFoundException('故事不存在');
    }

    // 检查权限
    if (story.privacy === 3 && story.userId !== userId) {
      throw new ForbiddenException('无权访问此故事');
    }

    // privacy === 2（仅家人可见）：未登录一律拒绝，登录用户须为家人
    if (story.privacy === 2 && story.userId !== userId) {
      if (!userId) {
        throw new ForbiddenException('无权访问此故事');
      }
      // 检查是否是家人关系
      const family = await this.prisma.userFamily.findFirst({
        where: {
          elderId: BigInt(story.userId),
          familyId: BigInt(userId),
          status: 1,
        },
      });
      if (!family) {
        throw new ForbiddenException('无权访问此故事');
      }
    }

    // 增加浏览次数
    await this.storyModel.findByIdAndUpdate(id, {
      $inc: { viewCount: 1 },
    });

    // 获取作者信息
    const authorData = await this.prisma.user.findUnique({
      where: { id: BigInt(story.userId) },
      select: {
        id: true,
        nickname: true,
        avatar: true,
        role: true,
      },
    });

    const author = authorData ? {
      id: authorData.id.toString(),
      nickname: authorData.nickname,
      avatar: authorData.avatar,
      role: authorData.role,
    } : null;

    return {
      ...this.formatStory(story),
      author,
    };
  }

  /**
   * 更新故事
   */
  async update(id: string, userId: string, dto: UpdateStoryDto) {
    const story = await this.storyModel.findById(id).exec();

    if (!story || story.status !== 1) {
      throw new NotFoundException('故事不存在');
    }

    if (story.userId !== userId) {
      throw new ForbiddenException('无权修改此故事');
    }

    const allowedFields: (keyof UpdateStoryDto)[] = ['title', 'content', 'images', 'audioUrl', 'videoUrl', 'tags', 'privacy'];
    for (const key of allowedFields) {
      const value = dto[key];
      if (value !== undefined) {
        (story as any)[key] = value;
      }
    }
    const updatedStory = await story.save();

    this.logger.log(`用户 ${userId} 更新了故事: ${id}`);

    return this.formatStory(updatedStory);
  }

  /**
   * 删除故事
   */
  async remove(id: string, userId: string) {
    const story = await this.storyModel.findById(id).exec();

    if (!story || story.status !== 1) {
      throw new NotFoundException('故事不存在');
    }

    if (story.userId !== userId) {
      throw new ForbiddenException('无权删除此故事');
    }

    story.status = 2;
    story.deletedAt = new Date();
    await story.save();

    // 更新用户的故事计数
    await this.prisma.user.update({
      where: { id: BigInt(userId) },
      data: { storyCount: { decrement: 1 } },
    });

    this.logger.log(`用户 ${userId} 删除了故事: ${id}`);

    return { message: '删除成功' };
  }

  /**
   * 点赞/取消点赞故事 (toggle)
   */
  async like(id: string, userId: string) {
    const story = await this.storyModel.findById(id).exec();

    if (!story || story.status !== 1) {
      throw new NotFoundException('故事不存在');
    }

    const existingLike = await this.likeModel.findOne({
      userId,
      targetId: id,
      targetType: 'story',
    });

    if (existingLike) {
      if (existingLike.status === 1) {
        // 已点赞，取消点赞
        existingLike.status = 0;
        await existingLike.save();
        await this.storyModel.findByIdAndUpdate(id, {
          $inc: { likeCount: -1 },
        });
        this.logger.log(`用户 ${userId} 取消了点赞故事: ${id}`);
        return { message: '取消点赞成功', liked: false };
      } else {
        // 重新点赞
        existingLike.status = 1;
        await existingLike.save();
        await this.storyModel.findByIdAndUpdate(id, {
          $inc: { likeCount: 1 },
        });
        this.logger.log(`用户 ${userId} 点赞了故事: ${id}`);
        return { message: '点赞成功', liked: true };
      }
    } else {
      // 首次点赞
      await this.likeModel.create({
        userId,
        targetId: id,
        targetType: 'story',
        status: 1,
      });
      await this.storyModel.findByIdAndUpdate(id, {
        $inc: { likeCount: 1 },
      });
      this.logger.log(`用户 ${userId} 点赞了故事: ${id}`);
      return { message: '点赞成功', liked: true };
    }
  }

  /**
   * 获取评论列表
   */
  async getComments(storyId: string, query: QueryCommentDto) {
    const { page = 1, limit = 20, parentId } = query;
    const skip = (page - 1) * limit;

    // 检查故事是否存在
    const story = await this.storyModel.findById(storyId).exec();
    if (!story || story.status !== 1) {
      throw new NotFoundException('故事不存在');
    }

    const filter: any = {
      storyId,
      status: 1,
    };

    // 如果有 parentId，则查询回复；否则查询顶级评论
    if (parentId) {
      filter.parentId = parentId;
    } else {
      // 查询顶级评论：parentId 为 null 或不存在
      filter.$or = [
        { parentId: null },
        { parentId: { $exists: false } }
      ];
    }

    const [comments, total] = await Promise.all([
      this.commentModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.commentModel.countDocuments(filter).exec(),
    ]);

    // 获取评论用户信息
    const userIds = [...new Set(comments.map((c) => c.userId))];
    const users = await this.prisma.user.findMany({
      where: { id: { in: userIds.map((id) => BigInt(id)) } },
      select: {
        id: true,
        nickname: true,
        avatar: true,
        role: true,
      },
    });

    const userMap = new Map(users.map((u) => [
      u.id.toString(),
      {
        id: u.id.toString(),
        nickname: u.nickname,
        avatar: u.avatar,
        role: u.role,
      },
    ]));

    const formattedComments = comments.map((comment) => ({
      ...this.formatComment(comment),
      author: userMap.get(comment.userId) || null,
    }));

    return {
      list: formattedComments,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * 创建评论
   */
  async createComment(storyId: string, userId: string, dto: CreateCommentDto) {
    // 检查故事是否存在
    const story = await this.storyModel.findById(storyId).exec();
    if (!story || story.status !== 1) {
      throw new NotFoundException('故事不存在');
    }

    // 如果是回复评论，检查父评论是否存在
    if (dto.parentId) {
      const parentComment = await this.commentModel.findById(dto.parentId).exec();
      if (!parentComment || parentComment.status !== 1) {
        throw new NotFoundException('父评论不存在');
      }
    }

    const comment = new this.commentModel({
      storyId,
      userId,
      content: dto.content,
      parentId: dto.parentId,
      images: dto.images || [],
      status: 1,
    });

    const savedComment = await comment.save();

    // 更新故事的评论计数
    await this.storyModel.findByIdAndUpdate(storyId, {
      $inc: { commentCount: 1 },
    });

    this.logger.log(`用户 ${userId} 评论了故事: ${storyId}`);

    // 获取评论者信息
    const authorData = await this.prisma.user.findUnique({
      where: { id: BigInt(userId) },
      select: {
        id: true,
        nickname: true,
        avatar: true,
        role: true,
      },
    });

    const author = authorData ? {
      id: authorData.id.toString(),
      nickname: authorData.nickname,
      avatar: authorData.avatar,
      role: authorData.role,
    } : null;

    return {
      ...this.formatComment(savedComment),
      author,
    };
  }

  /**
   * 点赞/取消点赞评论 (toggle)
   */
  async likeComment(storyId: string, commentId: string, userId: string) {
    // 检查故事是否存在
    const story = await this.storyModel.findById(storyId).exec();
    if (!story || story.status !== 1) {
      throw new NotFoundException('故事不存在');
    }

    // 检查评论是否存在
    const comment = await this.commentModel.findById(commentId).exec();
    if (!comment || comment.status !== 1 || comment.storyId !== storyId) {
      throw new NotFoundException('评论不存在');
    }

    const existingLike = await this.likeModel.findOne({
      userId,
      targetId: commentId,
      targetType: 'comment',
    });

    if (existingLike) {
      if (existingLike.status === 1) {
        // 已点赞，取消点赞
        existingLike.status = 0;
        await existingLike.save();
        await this.commentModel.findByIdAndUpdate(commentId, {
          $inc: { likeCount: -1 },
        });
        this.logger.log(`用户 ${userId} 取消了点赞评论: ${commentId}`);
        return { message: '取消点赞成功', liked: false };
      } else {
        // 重新点赞
        existingLike.status = 1;
        await existingLike.save();
        await this.commentModel.findByIdAndUpdate(commentId, {
          $inc: { likeCount: 1 },
        });
        this.logger.log(`用户 ${userId} 点赞了评论: ${commentId}`);
        return { message: '点赞成功', liked: true };
      }
    } else {
      // 首次点赞
      await this.likeModel.create({
        userId,
        targetId: commentId,
        targetType: 'comment',
        status: 1,
      });
      await this.commentModel.findByIdAndUpdate(commentId, {
        $inc: { likeCount: 1 },
      });
      this.logger.log(`用户 ${userId} 点赞了评论: ${commentId}`);
      return { message: '点赞成功', liked: true };
    }
  }

  /**
   * 删除评论
   */
  async deleteComment(commentId: string, userId: string) {
    const comment = await this.commentModel.findById(commentId).exec();

    if (!comment || comment.status !== 1) {
      throw new NotFoundException('评论不存在');
    }

    if (comment.userId !== userId) {
      throw new ForbiddenException('无权删除此评论');
    }

    comment.status = 2;
    comment.deletedAt = new Date();
    await comment.save();

    // 更新故事的评论计数
    await this.storyModel.findByIdAndUpdate(comment.storyId, {
      $inc: { commentCount: -1 },
    });

    this.logger.log(`用户 ${userId} 删除了评论: ${commentId}`);

    return { message: '删除成功' };
  }

  /**
   * 格式化评论数据
   */
  private formatComment(comment: any) {
    return {
      id: comment._id.toString(),
      storyId: comment.storyId,
      userId: comment.userId,
      parentId: comment.parentId,
      content: comment.content,
      images: comment.images || [],
      likeCount: comment.likeCount || 0,
      status: comment.status,
      createdAt: comment.createdAt,
      updatedAt: comment.updatedAt,
    };
  }

  /**
   * 格式化故事数据
   */
  private formatStory(story: any) {
    return {
      id: story._id.toString(),
      userId: story.userId,
      title: story.title,
      content: story.content,
      type: story.type,
      images: story.images || [],
      audioUrl: story.audioUrl,
      videoUrl: story.videoUrl,
      tags: story.tags || [],
      viewCount: story.viewCount || 0,
      likeCount: story.likeCount || 0,
      commentCount: story.commentCount || 0,
      privacy: story.privacy,
      status: story.status,
      publishedAt: story.publishedAt,
      createdAt: story.createdAt,
      updatedAt: story.updatedAt,
    };
  }
}

