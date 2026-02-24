# Prisma数据库迁移

## 初始化数据库

```bash
# 1. 生成Prisma客户端
npm run prisma:generate

# 2. 创建第一个迁移（初始化）
npx prisma migrate dev --name init

# 这将：
# - 创建migrations文件夹
# - 生成SQL迁移文件
# - 执行迁移，创建所有表
# - 重新生成Prisma客户端
```

## 常用命令

```bash
# 开发环境迁移
npm run prisma:migrate

# 生产环境迁移
npm run prisma:migrate:prod

# Prisma Studio（数据库可视化）
npm run prisma:studio

# 重置数据库（谨慎使用）
npx prisma migrate reset

# 查看迁移状态
npx prisma migrate status
```

## 迁移流程

### 1. 修改schema.prisma

```prisma
model NewTable {
  id Int @id @default(autoincrement())
  name String
  createdAt DateTime @default(now())
}
```

### 2. 创建迁移

```bash
npx prisma migrate dev --name add_new_table
```

### 3. 查看生成的SQL

迁移文件位于：`prisma/migrations/YYYYMMDDHHMMSS_add_new_table/migration.sql`

### 4. 应用到生产环境

```bash
# 在生产服务器上
npm run prisma:migrate:prod
```

## 注意事项

⚠️ **生产环境迁移前必须备份数据库！**

```bash
# PostgreSQL备份
pg_dump -U postgres -d elderlycare > backup_$(date +%Y%m%d).sql

# 恢复
psql -U postgres -d elderlycare < backup_20260111.sql
```

## 数据填充（Seeding）

创建 `prisma/seed.ts` 文件来填充初始数据：

```typescript
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // 创建测试用户
  const user = await prisma.user.create({
    data: {
      phone: '13800138000',
      nickname: '测试用户',
      status: 1,
      role: 1,
    },
  });

  console.log('✅ 数据填充完成');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

运行填充：
```bash
npm run prisma:seed
```

