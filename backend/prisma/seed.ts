import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  let user = await prisma.user.findFirst({
    where: { phone: '13800138000' },
  });

  if (!user) {
    user = await prisma.user.create({
      data: {
        phone: '13800138000',
        nickname: '测试用户',
        status: 1,
        role: 1,
      },
    });
    console.log('✅ 创建测试用户:', user.nickname);
  }

  const groupCount = await prisma.group.count();
  if (groupCount === 0) {
    const groups = await Promise.all([
      prisma.group.create({
        data: {
          name: '广场舞爱好者',
          description: '每周三、五晚上一起跳广场舞，强身健体',
          coverImage: 'https://picsum.photos/400/300?random=1',
          category: 'dance',
          creatorId: user.id,
          city: '北京市',
          district: '朝阳区',
          address: '人民公园东门',
          tags: ['每周三晚上', '人民公园', '广场舞'],
          memberCount: 0,
          needApprove: true,
          status: 1,
        },
      }),
      prisma.group.create({
        data: {
          name: '书法交流圈',
          description: '书法爱好者聚会，交流心得，线下课程',
          coverImage: 'https://picsum.photos/400/300?random=2',
          category: 'culture',
          creatorId: user.id,
          city: '北京市',
          district: '海淀区',
          address: '文化馆',
          tags: ['线下课程', '初学者友好'],
          memberCount: 0,
          needApprove: false,
          status: 1,
        },
      }),
      prisma.group.create({
        data: {
          name: '钓鱼俱乐部',
          description: '周末一起去东湖钓鱼，享受悠闲时光',
          coverImage: 'https://picsum.photos/400/300?random=3',
          category: 'sport',
          creatorId: user.id,
          city: '北京市',
          district: '东城区',
          address: '东湖公园',
          tags: ['周末活动', '东湖'],
          memberCount: 0,
          needApprove: true,
          status: 1,
        },
      }),
    ]);

    for (const group of groups) {
      await prisma.groupMember.create({
        data: {
          groupId: group.id,
          userId: user.id,
          role: 3,
          status: 1,
          joinedAt: new Date(),
        },
      });
      await prisma.group.update({
        where: { id: group.id },
        data: { memberCount: 1 },
      });
    }

    const activityCount = await prisma.activity.count();
    if (activityCount === 0 && groups.length > 0) {
      const now = new Date();
      await prisma.activity.create({
        data: {
          groupId: groups[0].id,
          creatorId: user.id,
          title: '本周三广场舞交流会',
          description: '一起来学习新舞步，交流心得',
          startTime: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000),
          endTime: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000 + 90 * 60 * 1000),
          location: '人民公园东门广场',
          maxParticipants: 50,
          participantCount: 0,
          status: 1,
        },
      });
      await prisma.activity.create({
        data: {
          groupId: groups[1].id,
          creatorId: user.id,
          title: '书法入门课',
          description: '零基础书法教学，欢迎初学者',
          startTime: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000),
          endTime: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000 + 120 * 60 * 1000),
          location: '文化馆三楼',
          maxParticipants: 20,
          participantCount: 0,
          status: 1,
        },
      });
      await prisma.group.update({
        where: { id: groups[0].id },
        data: { activityCount: { increment: 1 } },
      });
      await prisma.group.update({
        where: { id: groups[1].id },
        data: { activityCount: { increment: 1 } },
      });
    }

    console.log('✅ 创建了', groups.length, '个小组和2个活动');
  } else {
    console.log('✅ 小组数据已存在，跳过创建');
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
