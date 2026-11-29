import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { StoryAiService } from './story-ai.service';
import { PolishStoryDto, GenerateAutobiographyDto, GenerateVideoDto, QueryAutobiographyDto } from './dto/polish-story.dto';
import { CurrentUser, UserPayload } from '../../common/decorators/current-user.decorator';

/**
 * AI故事服务控制器
 * 提供AI润色、自传生成、视频生成等智能化功能
 */
@Controller('stories/ai')
export class StoryAiController {
  constructor(private readonly storyAiService: StoryAiService) {}

  /**
   * AI润色故事内容
   * POST /api/v1/stories/ai/polish
   */
  @Post('polish')
  @HttpCode(HttpStatus.OK)
  async polishStory(
    @CurrentUser() user: UserPayload,
    @Body() dto: PolishStoryDto,
  ) {
    const result = await this.storyAiService.polishStory(user.userId, dto);
    return {
      message: '润色完成',
      data: result,
    };
  }

  /**
   * 生成人生自传
   * POST /api/v1/stories/ai/autobiography
   */
  @Post('autobiography')
  @HttpCode(HttpStatus.OK)
  async generateAutobiography(
    @CurrentUser() user: UserPayload,
    @Body() dto: GenerateAutobiographyDto,
  ) {
    const result = await this.storyAiService.generateAutobiography(user.userId, dto);
    return {
      message: '自传生成成功',
      data: result,
    };
  }

  /**
   * 获取自传列表
   * GET /api/v1/stories/ai/autobiographies
   */
  @Get('autobiographies')
  async getAutobiographies(
    @CurrentUser() user: UserPayload,
    @Query() query: QueryAutobiographyDto,
  ) {
    const result = await this.storyAiService.getAutobiographies(user.userId, query);
    return {
      message: '获取成功',
      data: result,
    };
  }

  /**
   * 获取自传详情
   * GET /api/v1/stories/ai/autobiographies/:id
   */
  @Get('autobiographies/:id')
  async getAutobiographyDetail(
    @CurrentUser() user: UserPayload,
    @Param('id') id: string,
  ) {
    const result = await this.storyAiService.getAutobiographyDetail(user.userId, id);
    return {
      message: '获取成功',
      data: result,
    };
  }

  /**
   * 删除自传
   * DELETE /api/v1/stories/ai/autobiographies/:id
   */
  @Delete('autobiographies/:id')
  @HttpCode(HttpStatus.OK)
  async deleteAutobiography(
    @CurrentUser() user: UserPayload,
    @Param('id') id: string,
  ) {
    await this.storyAiService.deleteAutobiography(user.userId, id);
    return {
      message: '删除成功',
    };
  }

  /**
   * 生成朗读音频（仅语音，不做视频）
   * POST /api/v1/stories/ai/audio
   */
  @Post('audio')
  @HttpCode(HttpStatus.OK)
  async generateAudio(
    @CurrentUser() user: UserPayload,
    @Body() dto: GenerateVideoDto,
  ) {
    const result = await this.storyAiService.generateAudio(user.userId, dto);
    return {
      message: result.message,
      data: result,
    };
  }

  /**
   * 生成朗读视频
   * POST /api/v1/stories/ai/video
   */
  @Post('video')
  @HttpCode(HttpStatus.OK)
  async generateVideo(
    @CurrentUser() user: UserPayload,
    @Body() dto: GenerateVideoDto,
  ) {
    const result = await this.storyAiService.generateVideo(user.userId, dto);
    return {
      message: result.message,
      data: result,
    };
  }
}
