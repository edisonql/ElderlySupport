import { Controller, Get, Put, Post, Delete, Body, Param, UseGuards, ParseIntPipe } from '@nestjs/common';
import { IsString, IsOptional, IsNumber, IsBoolean, IsInt, IsNotEmpty, Matches, Min, Max, MinLength, MaxLength } from 'class-validator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UserService } from './user.service';
import { CurrentUser, UserPayload } from '../../common/decorators/current-user.decorator';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MinLength(2, { message: '昵称至少 2 个字符' })
  @MaxLength(20, { message: '昵称最多 20 个字符' })
  nickname?: string;

  @IsOptional()
  @IsString()
  avatar?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(2)
  gender?: number;

  @IsOptional()
  @IsString()
  birthDate?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  bio?: string;

  @IsOptional()
  @IsString()
  realName?: string;

  @IsOptional()
  @IsString()
  idCard?: string;
}

export class UpdateSettingsDto {
  @IsOptional()
  @IsNumber()
  fontSize?: number;

  @IsOptional()
  @IsNumber()
  voiceSpeed?: number;

  @IsOptional()
  @IsBoolean()
  nightMode?: boolean;
}

export class AddFamilyDto {
  @IsNotEmpty({ message: '手机号不能为空' })
  @IsString()
  @Matches(/^1[3-9]\d{9}$/, { message: '手机号格式不正确' })
  phone: string;

  @IsOptional()
  @IsString()
  relation?: string;

  @IsOptional()
  @IsBoolean()
  isEmergency?: boolean;
}

export class UpdateFamilyDto {
  @IsOptional()
  @IsString()
  relation?: string;

  @IsOptional()
  @IsBoolean()
  isEmergency?: boolean;

  @IsOptional()
  @IsBoolean()
  canViewHealth?: boolean;

  @IsOptional()
  @IsBoolean()
  canViewLocation?: boolean;

  @IsOptional()
  @IsBoolean()
  canViewStory?: boolean;

  @IsOptional()
  @IsBoolean()
  canManageService?: boolean;

  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

@Controller('user')
@UseGuards(JwtAuthGuard)
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('profile')
  async getProfile(@CurrentUser() user: UserPayload) {
    return this.userService.getProfile(user.userId);
  }

  @Put('profile')
  async updateProfile(@CurrentUser() user: UserPayload, @Body() dto: UpdateProfileDto) {
    return this.userService.updateProfile(user.userId, dto);
  }

  @Put('settings')
  async updateSettings(@CurrentUser() user: UserPayload, @Body() dto: UpdateSettingsDto) {
    return this.userService.updateSettings(user.userId, dto);
  }

  @Get('family')
  async getFamilyMembers(@CurrentUser() user: UserPayload) {
    return this.userService.getFamilyMembers(user.userId);
  }

  @Post('family')
  async addFamilyMember(@CurrentUser() user: UserPayload, @Body() dto: AddFamilyDto) {
    return this.userService.addFamilyMember(user.userId, dto);
  }

  @Put('family/:id')
  async updateFamilyMember(
    @CurrentUser() user: UserPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateFamilyDto,
  ) {
    return this.userService.updateFamilyMember(user.userId, id, dto);
  }

  @Delete('family/:id')
  async removeFamilyMember(
    @CurrentUser() user: UserPayload,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.userService.removeFamilyMember(user.userId, id);
  }
}
