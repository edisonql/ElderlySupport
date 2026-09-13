import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { PrismaService } from '../../prisma/prisma.service';
import { Conversation, ConversationDocument } from '../ai/schemas/conversation.schema';

@Injectable()
export class UserService {
  constructor(
    private readonly prisma: PrismaService,
    @InjectModel(Conversation.name) private conversationModel: Model<ConversationDocument>,
  ) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: BigInt(userId) },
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

    const conversationCount = await this.conversationModel.countDocuments({
      userId: userId.toString(),
    });

    return {
      ...user,
      id: user.id.toString(),
      conversationCount,
    };
  }

  async updateProfile(userId: string, dto: any) {
    const data: any = {};

    if (dto.nickname) data.nickname = dto.nickname;
    if (dto.avatar) data.avatar = dto.avatar;
    if (dto.gender !== undefined) data.gender = dto.gender;
    if (dto.birthDate) data.birthDate = new Date(dto.birthDate);
    if (dto.address) data.address = dto.address;
    if (dto.bio) data.bio = dto.bio;
    if (dto.realName) data.realName = dto.realName;
    if (dto.idCard) data.idCard = dto.idCard;

    const user = await this.prisma.user.update({
      where: { id: BigInt(userId) },
      data,
      select: {
        id: true,
        nickname: true,
        avatar: true,
        gender: true,
        birthDate: true,
        address: true,
        bio: true,
        realName: true,
        idCard: true,
      },
    });

    return {
      ...user,
      id: user.id.toString(),
    };
  }

  async updateSettings(userId: string, dto: any) {
    const data: any = {};

    if (dto.fontSize !== undefined) data.fontSize = dto.fontSize;
    if (dto.voiceSpeed !== undefined) data.voiceSpeed = dto.voiceSpeed;
    if (dto.nightMode !== undefined) data.nightMode = dto.nightMode;

    const user = await this.prisma.user.update({
      where: { id: BigInt(userId) },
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

  async getFamilyMembers(userId: string) {
    const families = await this.prisma.userFamily.findMany({
      where: {
        elderId: BigInt(userId),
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

  async addFamilyMember(userId: string, dto: { phone: string; relation?: string; isEmergency?: boolean }) {
    const familyUser = await this.prisma.user.findUnique({
      where: { phone: dto.phone },
    });

    if (!familyUser) {
      throw new BadRequestException('该手机号未注册');
    }

    if (familyUser.id === BigInt(userId)) {
      throw new BadRequestException('不能添加自己为家人');
    }

    const existing = await this.prisma.userFamily.findUnique({
      where: {
        elderId_familyId: { elderId: BigInt(userId), familyId: familyUser.id },
      },
    });

    if (existing) {
      if (existing.status === 1) {
        throw new ConflictException('该用户已是家人');
      }
      // 重新激活已删除的关联
      await this.prisma.userFamily.update({
        where: { id: existing.id },
        data: { status: 1, relation: dto.relation || existing.relation, isEmergency: dto.isEmergency ?? existing.isEmergency },
      });
      return { message: '添加成功' };
    }

    await this.prisma.userFamily.create({
      data: {
        elderId: BigInt(userId),
        familyId: familyUser.id,
        relation: dto.relation || '家人',
        isEmergency: dto.isEmergency || false,
        status: 1,
      },
    });

    return { message: '添加成功' };
  }

  async updateFamilyMember(userId: string, familyId: number, dto: any) {
    const family = await this.prisma.userFamily.findUnique({
      where: { id: BigInt(familyId) },
    });

    if (!family || family.elderId !== BigInt(userId)) {
      throw new NotFoundException('家人关联不存在');
    }

    const data: any = {};
    if (dto.relation !== undefined) data.relation = dto.relation;
    if (dto.isEmergency !== undefined) data.isEmergency = dto.isEmergency;
    if (dto.canViewHealth !== undefined) data.canViewHealth = dto.canViewHealth;
    if (dto.canViewLocation !== undefined) data.canViewLocation = dto.canViewLocation;
    if (dto.canViewStory !== undefined) data.canViewStory = dto.canViewStory;
    if (dto.canManageService !== undefined) data.canManageService = dto.canManageService;
    if (dto.sortOrder !== undefined) data.sortOrder = dto.sortOrder;

    await this.prisma.userFamily.update({
      where: { id: BigInt(familyId) },
      data,
    });

    return { message: '更新成功' };
  }

  async removeFamilyMember(userId: string, familyId: number) {
    const family = await this.prisma.userFamily.findUnique({
      where: { id: BigInt(familyId) },
    });

    if (!family || family.elderId !== BigInt(userId)) {
      throw new NotFoundException('家人关联不存在');
    }

    await this.prisma.userFamily.update({
      where: { id: BigInt(familyId) },
      data: { status: 0 },
    });

    return { message: '删除成功' };
  }
}

