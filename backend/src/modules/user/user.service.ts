import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: bigint) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        phone: true,
        nickname: true,
        avatar: true,
        realName: true,
        gender: true,
        birthDate: true,
        idCard: true,
        address: true,
        bio: true,
        fontSize: true,
        voiceSpeed: true,
        nightMode: true,
        role: true,
        vipLevel: true,
        vipExpireAt: true,
        province: true,
        city: true,
        district: true,
        storyCount: true,
        healthRecordCount: true,
        orderCount: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    return {
      ...user,
      id: user.id.toString(),
    };
  }

  async updateProfile(userId: bigint, dto: any) {
    const data: any = {};

    if (dto.nickname) data.nickname = dto.nickname;
    if (dto.avatar) data.avatar = dto.avatar;
    if (dto.gender !== undefined) data.gender = dto.gender;
    if (dto.birthDate) data.birthDate = new Date(dto.birthDate);
    if (dto.address) data.address = dto.address;
    if (dto.bio) data.bio = dto.bio;

    const user = await this.prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        nickname: true,
        avatar: true,
        gender: true,
        birthDate: true,
        address: true,
        bio: true,
      },
    });

    return {
      ...user,
      id: user.id.toString(),
    };
  }

  async updateSettings(userId: bigint, dto: any) {
    const data: any = {};

    if (dto.fontSize !== undefined) data.fontSize = dto.fontSize;
    if (dto.voiceSpeed !== undefined) data.voiceSpeed = dto.voiceSpeed;
    if (dto.nightMode !== undefined) data.nightMode = dto.nightMode;

    const user = await this.prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        fontSize: true,
        voiceSpeed: true,
        nightMode: true,
      },
    });

    return {
      ...user,
      id: user.id.toString(),
    };
  }

  async getFamilyMembers(userId: bigint) {
    const families = await this.prisma.userFamily.findMany({
      where: {
        elderId: userId,
        status: 1,
      },
      include: {
        family: {
          select: {
            id: true,
            nickname: true,
            avatar: true,
            phone: true,
          },
        },
      },
      orderBy: {
        sortOrder: 'asc',
      },
    });

    return families.map((f) => ({
      id: f.id.toString(),
      relation: f.relation,
      isEmergency: f.isEmergency,
      permissions: {
        canViewHealth: f.canViewHealth,
        canViewLocation: f.canViewLocation,
        canViewStory: f.canViewStory,
        canManageService: f.canManageService,
      },
      family: {
        id: f.family.id.toString(),
        nickname: f.family.nickname,
        avatar: f.family.avatar,
        phone: f.family.phone,
      },
    }));
  }
}

