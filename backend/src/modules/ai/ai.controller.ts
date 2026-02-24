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
import { AiService } from './ai.service';
import { ChatDto } from './dto/chat.dto';
import { VoiceToTextDto } from './dto/voice-to-text.dto';
import { CurrentUser, UserPayload } from '../../common/decorators/current-user.decorator';

/**
 * AI控制器
 * 处理AI对话相关的请求
 */
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  /**
   * 发送聊天消息
   * POST /api/v1/ai/chat
   */
  @Post('chat')
  @HttpCode(HttpStatus.OK)
  async chat(
    @CurrentUser() user: UserPayload,
    @Body() chatDto: ChatDto,
  ) {
    const result = await this.aiService.chat(user.userId, chatDto);
    return {
      message: '发送成功',
      data: result,
    };
  }

  /**
   * 获取对话历史
   * GET /api/v1/ai/conversations/:id
   */
  @Get('conversations/:id')
  async getConversation(
    @CurrentUser() user: UserPayload,
    @Param('id') id: string,
  ) {
    const conversation = await this.aiService.getConversation(user.userId, id);
    return {
      message: '获取成功',
      data: conversation,
    };
  }

  /**
   * 获取对话列表
   * GET /api/v1/ai/conversations
   */
  @Get('conversations')
  async getConversations(
    @CurrentUser() user: UserPayload,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    const result = await this.aiService.getConversations(
      user.userId,
      page || 1,
      limit || 10,
    );
    return {
      message: '获取成功',
      data: result,
    };
  }

  /**
   * 结束对话
   * POST /api/v1/ai/conversations/:id/end
   */
  @Post('conversations/:id/end')
  @HttpCode(HttpStatus.OK)
  async endConversation(
    @CurrentUser() user: UserPayload,
    @Param('id') id: string,
  ) {
    await this.aiService.endConversation(user.userId, id);
    return {
      message: '对话已结束',
    };
  }

  /**
   * 语音转文字
   * POST /api/v1/ai/voice-to-text
   */
  @Post('voice-to-text')
  @HttpCode(HttpStatus.OK)
  async voiceToText(
    @CurrentUser() user: UserPayload,
    @Body() voiceToTextDto: VoiceToTextDto,
  ) {
    const result = await this.aiService.voiceToText(user.userId, voiceToTextDto);
    return {
      message: '识别成功',
      data: result,
    };
  }
}

