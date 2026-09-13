import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { GroupsService } from './groups.service';
import { GroupPostsService } from '../group-posts/group-posts.service';
import { QueryGroupDto } from './dto/query-group.dto';
import { JoinGroupDto } from './dto/join-group.dto';
import { CreateGroupPostDto } from '../dto/create-group-post.dto';
import { QueryGroupPostDto } from '../dto/query-group-post.dto';
import { CurrentUser, UserPayload } from '../../../common/decorators/current-user.decorator';
import { Public } from '../../../common/decorators/public.decorator';

/**
 * 小组控制器
 */
@Controller('groups')
export class GroupsController {
  constructor(
    private readonly groupsService: GroupsService,
    private readonly groupPostsService: GroupPostsService,
  ) {}

  /**
   * 获取小组列表
   * GET /api/v1/groups
   */
  @Public()
  @Get()
  async findAll(
    @Query() query: QueryGroupDto,
    @CurrentUser() user?: UserPayload,
  ) {
    const page = query.page ?? 1;
    const pageSize = Math.min(query.pageSize ?? 10, 50);
    const result = await this.groupsService.findAll(
      { ...query, page, pageSize },
      user?.userId,
    );
    return {
      message: '获取成功',
      data: result,
    };
  }

  /**
   * 获取小组动态列表
   * GET /api/v1/groups/:id/posts
   */
  @Public()
  @Get(':id/posts')
  async getPosts(
    @Param('id') id: string,
    @Query() query: QueryGroupPostDto,
  ) {
    const result = await this.groupPostsService.findAll(id, query);
    return {
      message: '获取成功',
      data: result,
    };
  }

  /**
   * 发布小组动态
   * POST /api/v1/groups/:id/posts
   */
  @Post(':id/posts')
  @HttpCode(HttpStatus.CREATED)
  async createPost(
    @Param('id') id: string,
    @CurrentUser() user: UserPayload,
    @Body() dto: CreateGroupPostDto,
  ) {
    const result = await this.groupPostsService.create(id, user.userId, dto);
    return {
      message: '发布成功',
      data: result,
    };
  }

  /**
   * 点赞小组动态
   * POST /api/v1/groups/:id/posts/:postId/like
   */
  @Post(':id/posts/:postId/like')
  @HttpCode(HttpStatus.OK)
  async likePost(
    @Param('id') id: string,
    @Param('postId') postId: string,
    @CurrentUser() user: UserPayload,
  ) {
    await this.groupPostsService.like(id, postId, user.userId);
    return {
      message: '点赞成功',
    };
  }

  /**
   * 获取小组动态评论
   * GET /api/v1/groups/:id/posts/:postId/comments
   */
  @Public()
  @Get(':id/posts/:postId/comments')
  async getPostComments(
    @Param('id') id: string,
    @Param('postId') postId: string,
    @Query('page') pageStr?: string,
    @Query('limit') limitStr?: string,
  ) {
    const page = pageStr ? parseInt(pageStr, 10) : 1;
    const limit = limitStr ? parseInt(limitStr, 10) : 20;
    const result = await this.groupPostsService.getComments(id, postId, {
      page,
      limit,
    });
    return {
      message: '获取成功',
      data: result,
    };
  }

  /**
   * 创建小组动态评论
   * POST /api/v1/groups/:id/posts/:postId/comments
   */
  @Post(':id/posts/:postId/comments')
  @HttpCode(HttpStatus.CREATED)
  async createPostComment(
    @Param('id') id: string,
    @Param('postId') postId: string,
    @CurrentUser() user: UserPayload,
    @Body() body: { content: string; parentId?: string },
  ) {
    const result = await this.groupPostsService.createComment(
      id,
      postId,
      user.userId,
      body.content,
      body.parentId,
    );
    return {
      message: result.message,
      data: { id: result.id },
    };
  }

  /**
   * 获取小组详情
   * GET /api/v1/groups/:id
   */
  @Public()
  @Get(':id')
  async findOne(
    @Param('id') id: string,
    @CurrentUser() user?: UserPayload,
  ) {
    const group = await this.groupsService.findOne(id, user?.userId);
    return {
      message: '获取成功',
      data: group,
    };
  }

  /**
   * 获取小组成员列表
   * GET /api/v1/groups/:id/members
   */
  @Public()
  @Get(':id/members')
  async getMembers(@Param('id') id: string) {
    const result = await this.groupsService.getMembers(id);
    return {
      message: '获取成功',
      data: result,
    };
  }

  /**
   * 加入小组
   * POST /api/v1/groups/:id/join
   */
  @Post(':id/join')
  @HttpCode(HttpStatus.OK)
  async join(
    @Param('id') id: string,
    @CurrentUser() user: UserPayload,
    @Body() dto?: JoinGroupDto,
  ) {
    const result = await this.groupsService.join(id, user.userId, dto);
    return {
      message: result.message,
      data: { status: result.status },
    };
  }

  /**
   * 获取待审核的加入申请列表
   * GET /api/v1/groups/:id/requests
   */
  @Get(':id/requests')
  async getJoinRequests(
    @Param('id') id: string,
    @CurrentUser() user: UserPayload,
  ) {
    const result = await this.groupsService.getJoinRequests(id, user.userId);
    return {
      message: '获取成功',
      data: result,
    };
  }

  /**
   * 通过用户的加入申请
   * POST /api/v1/groups/:id/requests/:memberUserId/approve
   */
  @Post(':id/requests/:memberUserId/approve')
  @HttpCode(HttpStatus.OK)
  async approveJoinRequest(
    @Param('id') id: string,
    @Param('memberUserId') memberUserId: string,
    @CurrentUser() user: UserPayload,
  ) {
    const result = await this.groupsService.approveJoinRequest(id, memberUserId, user.userId);
    return {
      message: result.message,
    };
  }

  /**
   * 拒绝用户的加入申请
   * POST /api/v1/groups/:id/requests/:memberUserId/reject
   */
  @Post(':id/requests/:memberUserId/reject')
  @HttpCode(HttpStatus.OK)
  async rejectJoinRequest(
    @Param('id') id: string,
    @Param('memberUserId') memberUserId: string,
    @CurrentUser() user: UserPayload,
  ) {
    const result = await this.groupsService.rejectJoinRequest(id, memberUserId, user.userId);
    return {
      message: result.message,
    };
  }
}
