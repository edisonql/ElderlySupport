import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { MomentService } from './moment.service';
import { CreateMomentDto } from './dto/create-moment.dto';
import { CreateMomentCommentDto } from './dto/create-moment-comment.dto';
import { CurrentUser, UserPayload } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';

/**
 * 动态控制器
 */
@Controller('moments')
export class MomentController {
  constructor(private readonly momentService: MomentService) {}

  /**
   * 动态列表
   * GET /api/v1/moments
   */
  @Public()
  @Get()
  async findAll(
    @Query('page') pageStr?: string,
    @Query('pageSize') pageSizeStr?: string,
    @CurrentUser() user?: UserPayload,
  ) {
    const page = pageStr ? parseInt(pageStr, 10) : 1;
    const pageSize = Math.min(pageSizeStr ? parseInt(pageSizeStr, 10) : 10, 50);
    const result = await this.momentService.findAll(page, pageSize, user?.userId);
    return {
      message: '获取成功',
      data: result,
    };
  }

  /**
   * 我的动态列表
   * GET /api/v1/moments/mine
   */
  @Get('mine')
  async findMine(
    @CurrentUser() user: UserPayload,
    @Query('page') pageStr?: string,
    @Query('pageSize') pageSizeStr?: string,
  ) {
    const page = pageStr ? parseInt(pageStr, 10) : 1;
    const pageSize = Math.min(pageSizeStr ? parseInt(pageSizeStr, 10) : 10, 50);
    const result = await this.momentService.findMine(user.userId, page, pageSize);
    return {
      message: '获取成功',
      data: result,
    };
  }

  /**
   * 发布动态
   * POST /api/v1/moments
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @CurrentUser() user: UserPayload,
    @Body() dto: CreateMomentDto,
  ) {
    const result = await this.momentService.create(user.userId, dto.content, dto.images);
    return {
      message: '发布成功',
      data: result,
    };
  }

  /**
   * 点赞动态
   * POST /api/v1/moments/:id/like
   */
  @Post(':id/like')
  @HttpCode(HttpStatus.OK)
  async like(
    @Param('id') id: string,
    @CurrentUser() user: UserPayload,
  ) {
    const result = await this.momentService.like(id, user.userId);
    return {
      message: result.message,
    };
  }

  /**
   * 取消点赞
   * DELETE /api/v1/moments/:id/like
   */
  @Delete(':id/like')
  async unlike(
    @Param('id') id: string,
    @CurrentUser() user: UserPayload,
  ) {
    const result = await this.momentService.unlike(id, user.userId);
    return {
      message: result.message,
    };
  }

  /**
   * 动态评论列表
   * GET /api/v1/moments/:id/comments
   */
  @Public()
  @Get(':id/comments')
  async getComments(
    @Param('id') id: string,
    @Query('page') pageStr?: string,
    @Query('pageSize') pageSizeStr?: string,
  ) {
    const page = pageStr ? parseInt(pageStr, 10) : 1;
    const pageSize = Math.min(pageSizeStr ? parseInt(pageSizeStr, 10) : 20, 50);
    const result = await this.momentService.getComments(id, page, pageSize);
    return {
      message: '获取成功',
      data: result,
    };
  }

  /**
   * 发表动态评论
   * POST /api/v1/moments/:id/comments
   */
  @Post(':id/comments')
  @HttpCode(HttpStatus.CREATED)
  async createComment(
    @Param('id') id: string,
    @CurrentUser() user: UserPayload,
    @Body() dto: CreateMomentCommentDto,
  ) {
    const result = await this.momentService.createComment(
      id,
      user.userId,
      dto.content,
      dto.parentId,
    );
    return {
      message: result.message,
      data: {
        id: result.id,
        comment: result,
      },
    };
  }
}