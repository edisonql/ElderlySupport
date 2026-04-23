import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ActivitiesService } from './activities.service';
import { QueryActivityDto } from './dto/query-activity.dto';
import { CurrentUser, UserPayload } from '../../../common/decorators/current-user.decorator';
import { Public } from '../../../common/decorators/public.decorator';

/**
 * 活动控制器
 */
@Controller('activities')
export class ActivitiesController {
  constructor(private readonly activitiesService: ActivitiesService) {}

  /**
   * 获取活动列表
   * GET /api/v1/activities
   */
  @Public()
  @Get()
  async findAll(
    @Query() query: QueryActivityDto,
    @CurrentUser() user?: UserPayload,
  ) {
    const page = query.page ?? 1;
    const pageSize = Math.min(query.pageSize ?? 10, 50);
    const result = await this.activitiesService.findAll(
      { ...query, page, pageSize },
      user?.userId,
    );
    return {
      message: '获取成功',
      data: result,
    };
  }

  /**
   * 获取活动详情
   * GET /api/v1/activities/:id
   */
  @Public()
  @Get(':id')
  async findOne(
    @Param('id') id: string,
    @CurrentUser() user?: UserPayload,
  ) {
    const activity = await this.activitiesService.findOne(id, user?.userId);
    return {
      message: '获取成功',
      data: activity,
    };
  }

  /**
   * 报名活动
   * POST /api/v1/activities/:id/join
   */
  @Post(':id/join')
  @HttpCode(HttpStatus.OK)
  async join(
    @Param('id') id: string,
    @CurrentUser() user: UserPayload,
  ) {
    await this.activitiesService.join(id, user.userId);
    return {
      message: '报名成功',
    };
  }
}
