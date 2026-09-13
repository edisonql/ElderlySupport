import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class FriendService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 好友列表
   */
  async getFriends(userId: string, page: number = 1, pageSize: number = 20) {
    const uid = BigInt(userId);
    const skip = (page - 1) * pageSize;

    const where: any = {
      status: 1,
      OR: [{ userId: uid }, { friendId: uid }],
    };

    const [friends, total] = await Promise.all([
      this.prisma.userFriend.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip,
        take: pageSize,
        include: {
          user: {
            select: { id: true, nickname: true, avatar: true, phone: true },
          },
          friend: {
            select: { id: true, nickname: true, avatar: true, phone: true },
          },
        },
      }),
      this.prisma.userFriend.count({ where }),
    ]);

    const list = friends.map((f) => {
      // 对方是 friend 侧（我发起）或 user 侧（对方发起）
      const peer = f.friendId === uid ? f.user : f.friend;
      return {
        id: f.id.toString(),
        friendId: peer.id.toString(),
        nickname: peer.nickname,
        avatar: peer.avatar,
        phone: peer.phone,
        applyMessage: f.applyMessage,
        createdAt: f.createdAt,
      };
    });

    return { list, total, page, pageSize };
  }

  /**
   * 收到的好友申请列表
   */
  async getRequests(userId: string) {
    const uid = BigInt(userId);
    const requests = await this.prisma.userFriend.findMany({
      where: { friendId: uid, status: 0 },
      include: {
        user: {
          select: { id: true, nickname: true, avatar: true, phone: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return requests.map((r) => ({
      id: r.id.toString(),
      userId: r.userId.toString(),
      nickname: r.user.nickname,
      avatar: r.user.avatar,
      phone: r.user.phone,
      applyMessage: r.applyMessage,
      createdAt: r.createdAt,
    }));
  }

  /**
   * 发送好友申请
   */
  async sendRequest(userId: string, friendId: string, applyMessage?: string) {
    const uid = BigInt(userId);
    const fid = BigInt(friendId);

    if (uid === fid) {
      throw new BadRequestException('不能添加自己为好友');
    }

    const target = await this.prisma.user.findUnique({
      where: { id: fid },
    });
    if (!target) {
      throw new NotFoundException('用户不存在');
    }

    // 校验对方是否允许陌生人私信/申请（allowStrangerMessage 在 UserSetting）
    const targetSetting = await this.prisma.userSetting.findUnique({
      where: { userId: fid },
    });
    if (targetSetting && !targetSetting.allowStrangerMessage) {
      const alreadyApplied = await this.prisma.userFriend.findFirst({
        where: {
          status: { in: [0, 1] },
          OR: [
            { userId: uid, friendId: fid },
            { userId: fid, friendId: uid },
          ],
        },
      });
      if (!alreadyApplied) {
        throw new BadRequestException('对方暂不允许陌生人添加，请先完善资料或通过家人介绍');
      }
    }

    // 检查是否已有关系记录（任一方向）
    const existing = await this.prisma.userFriend.findFirst({
      where: {
        OR: [
          { userId: uid, friendId: fid },
          { userId: fid, friendId: uid },
        ],
      },
    });

    if (existing) {
      if (existing.status === 1) {
        throw new ConflictException('你们已经是好友了');
      }
      if (existing.status === 0) {
        throw new ConflictException('好友申请已发送，等待对方确认');
      }
      if (existing.status === 2) {
        throw new BadRequestException('对方已拒绝过您的好友申请');
      }
      if (existing.status === 3) {
        // 重新申请
        await this.prisma.userFriend.update({
          where: { id: existing.id },
          data: {
            status: 0,
            applyMessage: applyMessage,
            readAt: null,
            userId: uid,
            friendId: fid,
          },
        });
        return { message: '好友申请已发送' };
      }
    }

    await this.prisma.userFriend.create({
      data: {
        userId: uid,
        friendId: fid,
        status: 0,
        applyMessage,
      },
    });

    return { message: '好友申请已发送' };
  }

  /**
   * 通过好友申请
   */
  async approveRequest(requestId: string, userId: string) {
    const uid = BigInt(userId);
    const record = await this.prisma.userFriend.findUnique({
      where: { id: BigInt(requestId) },
    });

    if (!record || record.friendId !== uid) {
      throw new NotFoundException('好友申请不存在');
    }
    if (record.status !== 0) {
      throw new BadRequestException('该申请已处理');
    }

    await this.prisma.userFriend.update({
      where: { id: record.id },
      data: { status: 1, readAt: new Date() },
    });

    return { message: '已添加为好友' };
  }

  /**
   * 拒绝好友申请
   */
  async rejectRequest(requestId: string, userId: string) {
    const uid = BigInt(userId);
    const record = await this.prisma.userFriend.findUnique({
      where: { id: BigInt(requestId) },
    });

    if (!record || record.friendId !== uid) {
      throw new NotFoundException('好友申请不存在');
    }
    if (record.status !== 0) {
      throw new BadRequestException('该申请已处理');
    }

    await this.prisma.userFriend.update({
      where: { id: record.id },
      data: { status: 2 },
    });

    return { message: '已拒绝申请' };
  }

  /**
   * 删除好友
   */
  async removeFriend(userId: string, friendId: string) {
    const uid = BigInt(userId);
    const fid = BigInt(friendId);

    const record = await this.prisma.userFriend.findFirst({
      where: {
        status: 1,
        OR: [
          { userId: uid, friendId: fid },
          { userId: fid, friendId: uid },
        ],
      },
    });

    if (!record) {
      throw new NotFoundException('好友关系不存在');
    }

    await this.prisma.userFriend.update({
      where: { id: record.id },
      data: { status: 3 },
    });

    return { message: '已删除好友' };
  }

  /**
   * 搜索用户（按手机号或昵称）
   */
  async searchUsers(keyword: string, currentUserId: string) {
    const uid = BigInt(currentUserId);

    const users = await this.prisma.user.findMany({
      where: {
        status: 1,
        id: { not: uid },
        OR: [
          { phone: { contains: keyword } },
          { nickname: { contains: keyword } },
        ],
      },
      select: { id: true, nickname: true, avatar: true, phone: true },
      take: 20,
    });

    const ids = users.map((u) => u.id);
    const relations = await this.prisma.userFriend.findMany({
      where: {
        OR: [
          { userId: uid, friendId: { in: ids } },
          { userId: { in: ids }, friendId: uid },
        ],
      },
    });
    const relationMap = new Map<string, number>();
    relations.forEach((r) => {
      const peerId = r.userId === uid ? r.friendId : r.userId;
      relationMap.set(peerId.toString(), r.status);
    });

    return users.map((u) => ({
      id: u.id.toString(),
      nickname: u.nickname,
      avatar: u.avatar,
      phone: u.phone,
      friendStatus: relationMap.get(u.id.toString()) ?? -1, // -1 无关系,0 待确认,1 已添加,2 已拒绝,3 已删除
    }));
  }

  /**
   * 获取与某好友的聊天记录（分页，加载时标记已读）
   */
  async getMessages(userId: string, friendId: string, page: number = 1, pageSize: number = 20) {
    const uid = BigInt(userId);
    const fid = BigInt(friendId);

    await this.assertFriend(uid, fid);

    const skip = (page - 1) * pageSize;
    const where = {
      OR: [
        { senderId: uid, receiverId: fid },
        { senderId: fid, receiverId: uid },
      ],
    };

    // 标记对方发来的消息为已读
    await this.prisma.privateMessage.updateMany({
      where: { senderId: fid, receiverId: uid, status: 0 },
      data: { status: 1 },
    });

    const [messages, total] = await Promise.all([
      this.prisma.privateMessage.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
      this.prisma.privateMessage.count({ where }),
    ]);

    const list = messages
      .map((m) => ({
        id: m.id.toString(),
        senderId: m.senderId.toString(),
        receiverId: m.receiverId.toString(),
        content: m.content,
        messageType: m.messageType,
        status: m.status,
        createdAt: m.createdAt,
      }))
      .reverse();

    return { list, total, page, pageSize };
  }

  /**
   * 发送私信
   */
  async sendMessage(userId: string, friendId: string, content: string, messageType: number = 0) {
    const uid = BigInt(userId);
    const fid = BigInt(friendId);

    await this.assertFriend(uid, fid);

    const message = await this.prisma.privateMessage.create({
      data: {
        senderId: uid,
        receiverId: fid,
        content,
        messageType,
        status: 0,
      },
    });

    return {
      id: message.id.toString(),
      senderId: message.senderId.toString(),
      receiverId: message.receiverId.toString(),
      content: message.content,
      messageType: message.messageType,
      createdAt: message.createdAt,
    };
  }

  /**
   * 未读消息数汇总
   */
  async getUnread(userId: string) {
    const uid = BigInt(userId);
    const unread = await this.prisma.privateMessage.findMany({
      where: { receiverId: uid, status: 0 },
      select: { senderId: true },
    });

    const count = unread.length;
    const senderMap = new Map<string, number>();
    unread.forEach((m) => {
      const key = m.senderId.toString();
      senderMap.set(key, (senderMap.get(key) || 0) + 1);
    });

    // 未处理的好友申请数
    const pendingRequests = await this.prisma.userFriend.count({
      where: { friendId: uid, status: 0 },
    });

    const byUser = [...senderMap.entries()].map(([friendId, cnt]) => ({
      friendId,
      count: cnt,
    }));

    return {
      total: count,
      pendingRequests,
      byUser,
    };
  }

  /**
   * 校验两人是否为好友
   */
  private async assertFriend(uid: bigint, fid: bigint) {
    const record = await this.prisma.userFriend.findFirst({
      where: {
        status: 1,
        OR: [
          { userId: uid, friendId: fid },
          { userId: fid, friendId: uid },
        ],
      },
    });
    if (!record) {
      throw new BadRequestException('你们还不是好友');
    }
  }
}
