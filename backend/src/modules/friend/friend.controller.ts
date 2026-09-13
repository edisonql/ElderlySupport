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
import { FriendService } from './friend.service';
import { SendFriendRequestDto } from './dto/send-friend-request.dto';
import { SendMessageDto } from './dto/send-message.dto';
import { CurrentUser, UserPayload } from '../../common/decorators/current-user.decorator';

/**
 * 好友/私信控制器
 */
@Controller('friends')
export class FriendController {
  constructor(private readonly friendService: FriendService) {}

  /**
   * 好友列表
   * GET /api/v1/friends
   */
  @Get()
  async getFriends(
    @CurrentUser() user: UserPayload,
    @Query('page') pageStr?: string,
    @Query('pageSize') pageSizeStr?: string,
  ) {
    const page = pageStr ? parseInt(pageStr, 10) : 1;
    const pageSize = Math.min(pageSizeStr ? parseInt(pageSizeStr, 10) : 20, 50);
    const result = await this.friendService.getFriends(user.userId, page, pageSize);
    return {
      message: '获取成功',
      data: result,
    };
  }

  /**
   * 收到的好友申请列表
   * GET /api/v1/friends/requests
   */
  @Get('requests')
  async getRequests(@CurrentUser() user: UserPayload) {
    const result = await this.friendService.getRequests(user.userId);
    return {
      message: '获取成功',
      data: result,
    };
  }

  /**
   * 未读消息数汇总
   * GET /api/v1/friends/unread
   */
  @Get('unread')
  async getUnread(@CurrentUser() user: UserPayload) {
    const result = await this.friendService.getUnread(user.userId);
    return {
      message: '获取成功',
      data: result,
    };
  }

  /**
   * 搜索用户
   * GET /api/v1/friends/search?keyword=
   */
  @Get('search')
  async searchUsers(
    @CurrentUser() user: UserPayload,
    @Query('keyword') keyword: string,
  ) {
    const result = await this.friendService.searchUsers(keyword || '', user.userId);
    return {
      message: '获取成功',
      data: result,
    };
  }

  /**
   * 发送好友申请
   * POST /api/v1/friends/request
   */
  @Post('request')
  @HttpCode(HttpStatus.CREATED)
  async sendRequest(
    @CurrentUser() user: UserPayload,
    @Body() dto: SendFriendRequestDto,
  ) {
    const result = await this.friendService.sendRequest(
      user.userId,
      dto.friendId,
      dto.applyMessage,
    );
    return {
      message: result.message,
    };
  }

  /**
   * 通过好友申请
   * POST /api/v1/friends/:id/approve
   */
  @Post(':id/approve')
  @HttpCode(HttpStatus.OK)
  async approveRequest(
    @Param('id') id: string,
    @CurrentUser() user: UserPayload,
  ) {
    const result = await this.friendService.approveRequest(id, user.userId);
    return {
      message: result.message,
    };
  }

  /**
   * 拒绝好友申请
   * POST /api/v1/friends/:id/reject
   */
  @Post(':id/reject')
  @HttpCode(HttpStatus.OK)
  async rejectRequest(
    @Param('id') id: string,
    @CurrentUser() user: UserPayload,
  ) {
    const result = await this.friendService.rejectRequest(id, user.userId);
    return {
      message: result.message,
    };
  }

  /**
   * 删除好友
   * DELETE /api/v1/friends/:friendId
   */
  @Delete(':friendId')
  async removeFriend(
    @Param('friendId') friendId: string,
    @CurrentUser() user: UserPayload,
  ) {
    const result = await this.friendService.removeFriend(user.userId, friendId);
    return {
      message: result.message,
    };
  }

  /**
   * 与某好友的聊天记录
   * GET /api/v1/friends/:friendId/messages
   */
  @Get(':friendId/messages')
  async getMessages(
    @Param('friendId') friendId: string,
    @CurrentUser() user: UserPayload,
    @Query('page') pageStr?: string,
    @Query('pageSize') pageSizeStr?: string,
  ) {
    const page = pageStr ? parseInt(pageStr, 10) : 1;
    const pageSize = Math.min(pageSizeStr ? parseInt(pageSizeStr, 10) : 20, 50);
    const result = await this.friendService.getMessages(user.userId, friendId, page, pageSize);
    return {
      message: '获取成功',
      data: result,
    };
  }

  /**
   * 发送私信
   * POST /api/v1/friends/:friendId/messages
   */
  @Post(':friendId/messages')
  @HttpCode(HttpStatus.CREATED)
  async sendMessage(
    @Param('friendId') friendId: string,
    @CurrentUser() user: UserPayload,
    @Body() dto: SendMessageDto,
  ) {
    const result = await this.friendService.sendMessage(
      user.userId,
      friendId,
      dto.content,
      dto.messageType ?? 0,
    );
    return {
      message: '发送成功',
      data: result,
    };
  }
}
