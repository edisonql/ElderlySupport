import { Controller, Get, Put, Body, UseGuards, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UserService } from './user.service';

export class UpdateProfileDto {
  nickname?: string;
  avatar?: string;
  gender?: number;
  birthDate?: string;
  address?: string;
  bio?: string;
}

export class UpdateSettingsDto {
  fontSize?: number;
  voiceSpeed?: number;
  nightMode?: boolean;
}

interface RequestWithUser extends Request {
  user: {
    id: bigint;
    phone: string;
    nickname: string;
    role: number;
    status: number;
  };
}

@Controller('user')
@UseGuards(JwtAuthGuard)
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('profile')
  async getProfile(@Request() req: RequestWithUser) {
    return this.userService.getProfile(req.user.id);
  }

  @Put('profile')
  async updateProfile(@Request() req: RequestWithUser, @Body() dto: UpdateProfileDto) {
    return this.userService.updateProfile(req.user.id, dto);
  }

  @Put('settings')
  async updateSettings(@Request() req: RequestWithUser, @Body() dto: UpdateSettingsDto) {
    return this.userService.updateSettings(req.user.id, dto);
  }

  @Get('family')
  async getFamilyMembers(@Request() req: RequestWithUser) {
    return this.userService.getFamilyMembers(req.user.id);
  }
}
