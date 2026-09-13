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
} from '@nestjs/common';
import { StoryService } from './story.service';
import { CreateStoryDto } from './dto/create-story.dto';
import { UpdateStoryDto } from './dto/update-story.dto';
import { QueryStoryDto } from './dto/query-story.dto';
import { CreateCommentDto } from './dto/create-comment.dto';
import { QueryCommentDto } from './dto/query-comment.dto';
import { CurrentUser, UserPayload } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';

/**
 * 故事控制器
 * 处理人生故事相关的请求
 */
@Controller('stories')
export class StoryController {
  constructor(private readonly storyService: StoryService) {}

  /**
   * 创建故事
   * POST /api/v1/stories
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @CurrentUser() user: UserPayload,
    @Body() createStoryDto: CreateStoryDto,
  ) {
    const story = await this.storyService.create(user.userId, createStoryDto);
    return {
      message: '创建成功',
      data: story,
    };
  }

  /**
   * 获取故事列表
   * GET /api/v1/stories
   */
  @Public()
  @Get()
  async findAll(
    @Query() query: QueryStoryDto,
    @CurrentUser() user?: UserPayload,
  ) {
    const result = await this.storyService.findAll(query, user?.userId);
    return {
      message: '获取成功',
      data: result,
    };
  }

  /**
   * 获取故事详情
   * GET /api/v1/stories/:id
   */
  @Public()
  @Get(':id')
  async findOne(
    @Param('id') id: string,
    @CurrentUser() user?: UserPayload,
  ) {
    const story = await this.storyService.findOne(id, user?.userId);
    return {
      message: '获取成功',
      data: story,
    };
  }

  /**
   * 更新故事
   * PATCH /api/v1/stories/:id
   */
  @Patch(':id')
  async update(
    @Param('id') id: string,
    @CurrentUser() user: UserPayload,
    @Body() updateStoryDto: UpdateStoryDto,
  ) {
    const story = await this.storyService.update(id, user.userId, updateStoryDto);
    return {
      message: '更新成功',
      data: story,
    };
  }

  /**
   * 删除故事
   * DELETE /api/v1/stories/:id
   */
  @Delete(':id')
  async remove(
    @Param('id') id: string,
    @CurrentUser() user: UserPayload,
  ) {
    await this.storyService.remove(id, user.userId);
    return {
      message: '删除成功',
    };
  }

  /**
   * 点赞故事
   * POST /api/v1/stories/:id/like
   */
  @Post(':id/like')
  @HttpCode(HttpStatus.OK)
  async like(
    @Param('id') id: string,
    @CurrentUser() user: UserPayload,
  ) {
    const result = await this.storyService.like(id, user.userId);
    return {
      message: result.message,
      data: { liked: result.liked },
    };
  }

  /**
   * 取消点赞故事
   * DELETE /api/v1/stories/:id/like
   */
  @Delete(':id/like')
  @HttpCode(HttpStatus.OK)
  async unlike(
    @Param('id') id: string,
    @CurrentUser() user: UserPayload,
  ) {
    const result = await this.storyService.like(id, user.userId);
    return {
      message: result.message,
      data: { liked: result.liked },
    };
  }

  /**
   * 获取故事评论列表
   * GET /api/v1/stories/:id/comments
   */
  @Public()
  @Get(':id/comments')
  async getComments(
    @Param('id') id: string,
    @Query() query: QueryCommentDto,
  ) {
    const result = await this.storyService.getComments(id, query);
    return {
      message: '获取成功',
      data: result,
    };
  }

  /**
   * 创建评论
   * POST /api/v1/stories/:id/comments
   */
  @Post(':id/comments')
  @HttpCode(HttpStatus.CREATED)
  async createComment(
    @Param('id') id: string,
    @CurrentUser() user: UserPayload,
    @Body() createCommentDto: CreateCommentDto,
  ) {
    const comment = await this.storyService.createComment(id, user.userId, createCommentDto);
    return {
      message: '评论成功',
      data: comment,
    };
  }

  /**
   * 点赞评论
   * POST /api/v1/stories/:id/comments/:commentId/like
   */
  @Post(':id/comments/:commentId/like')
  @HttpCode(HttpStatus.OK)
  async likeComment(
    @Param('id') id: string,
    @Param('commentId') commentId: string,
    @CurrentUser() user: UserPayload,
  ) {
    const result = await this.storyService.likeComment(id, commentId, user.userId);
    return {
      message: result.message,
      data: { liked: result.liked },
    };
  }

  /**
   * 删除评论
   * DELETE /api/v1/stories/:id/comments/:commentId
   */
  @Delete(':id/comments/:commentId')
  async deleteComment(
    @Param('commentId') commentId: string,
    @CurrentUser() user: UserPayload,
  ) {
    await this.storyService.deleteComment(commentId, user.userId);
    return {
      message: '删除成功',
    };
  }
}

