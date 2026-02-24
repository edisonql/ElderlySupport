# 长者伴（ElderlySupport）- 智慧养老服务平台

> 一个有温度的养老服务平台，让晚年生活更美好

## 项目介绍

长者伴是一个综合性的养老服务平台，提供健康管理、人生故事记录、社交圈子、AI智能陪伴、生活服务等功能。

### 核心功能

**C端（老人端）**
- 🏥 **健康管理**：血压、血糖、用药记录，智能提醒
- 📖 **人生故事**：记录人生回忆，家人评论互动
- 👥 **社交圈子**：兴趣小组、线下活动
- 🤖 **AI陪伴**：智能对话，情感陪伴
- 🛎️ **生活服务**：陪诊、送餐、家政等

**家人端（微信小程序）**
- 👀 **健康查看**：远程查看父母健康数据
- 📊 **健康报告**：月度健康分析报告
- 🔔 **关怀提醒**：异常预警、用药提醒
- 💬 **故事互动**：查看和评论父母的故事
- 🆘 **紧急联系**：一键呼叫父母

## 技术栈

### 前端
- **框架**：uni-app + Vue 3 + TypeScript
- **UI库**：uView UI 2.0（适老化定制）
- **状态管理**：Pinia
- **HTTP库**：uni-axios
- **平台**：iOS / Android / 微信小程序

### 后端
- **框架**：NestJS + TypeScript
- **ORM**：Prisma
- **数据库**：PostgreSQL + MongoDB + Redis
- **WebSocket**：Socket.io
- **任务队列**：Bull
- **认证**：JWT

### AI服务
- **对话**：讯飞星火大模型
- **内容生成**：通义千问
- **语音**：科大讯飞语音SDK

### DevOps
- **容器化**：Docker + Docker Compose
- **CI/CD**：GitHub Actions
- **监控**：Prometheus + Grafana
- **日志**：Winston + 阿里云SLS

## 项目结构

```
ElderlySupport/
├── backend/                    # 后端服务
│   ├── src/
│   │   ├── modules/           # 功能模块
│   │   │   ├── user/         # 用户模块
│   │   │   ├── health/       # 健康模块
│   │   │   ├── story/        # 故事模块
│   │   │   ├── social/       # 社交模块
│   │   │   ├── ai/           # AI模块
│   │   │   └── order/        # 订单模块
│   │   ├── common/           # 公共模块
│   │   ├── config/           # 配置
│   │   └── main.ts           # 入口文件
│   ├── prisma/               # 数据库模型
│   ├── test/                 # 测试文件
│   ├── package.json
│   └── tsconfig.json
│
├── frontend-elderly/          # C端（老人端）
│   ├── pages/                # 页面
│   ├── components/           # 组件
│   ├── store/                # 状态管理
│   ├── api/                  # API封装
│   ├── utils/                # 工具函数
│   ├── static/               # 静态资源
│   ├── App.vue
│   ├── main.js
│   ├── manifest.json
│   ├── pages.json
│   └── package.json
│
├── frontend-family/          # 家人端（微信小程序）
│   ├── pages/
│   ├── components/
│   ├── store/
│   ├── api/
│   └── package.json
│
├── docs/                     # 文档
│   ├── MVP原型设计文档.md
│   ├── 技术栈选型分析.md
│   ├── 数据库设计文档.md
│   ├── API接口设计文档.md
│   └── 部署运维方案.md
│
├── docker/                   # Docker配置
│   ├── nginx/
│   ├── postgres/
│   └── mongo/
│
├── scripts/                  # 脚本
│   ├── init-db.sql          # 数据库初始化
│   └── backup.sh            # 备份脚本
│
├── docker-compose.yml        # Docker编排
├── .env.example             # 环境变量示例
├── .gitignore
└── README.md
```

## 快速开始

### 环境要求

- Node.js >= 20.x
- PostgreSQL >= 14.x
- MongoDB >= 5.x
- Redis >= 7.x
- Docker >= 24.x (可选)

### 使用Docker开发（推荐）

```bash
# 1. 克隆项目
git clone https://github.com/yourusername/ElderlySupport.git
cd ElderlySupport

# 2. 复制环境变量
cp .env.example .env
# 编辑.env文件，配置数据库密码等

# 3. 启动所有服务
docker-compose up -d

# 4. 初始化数据库
docker-compose exec api npm run prisma:migrate

# 5. 访问服务
# API: http://localhost:3000
# Swagger文档: http://localhost:3000/api-docs
```

### 本地开发

#### 后端开发

```bash
cd backend

# 安装依赖
npm install

# 复制环境变量
cp .env.example .env

# 生成Prisma客户端
npm run prisma:generate

# 运行数据库迁移
npm run prisma:migrate

# 启动开发服务器
npm run start:dev

# 访问 http://localhost:3000
```

#### 前端开发（C端）

```bash
cd frontend-elderly

# 安装依赖
npm install

# 配置API地址（manifest.json）
# 修改 h5.devServer.proxy 配置

# 运行到H5（浏览器开发）
npm run dev:h5

# 运行到微信开发者工具
npm run dev:mp-weixin

# 运行到iOS（需要Mac）
npm run dev:app-ios

# 运行到Android
npm run dev:app-android
```

#### 前端开发（家人端）

```bash
cd frontend-family

# 安装依赖
npm install

# 运行到微信开发者工具
npm run dev:mp-weixin
```

## 数据库

### PostgreSQL表结构

主要表：
- `users` - 用户表
- `user_families` - 家人关系表
- `health_records` - 健康记录表
- `medicines` - 药品表
- `groups` - 小组表
- `activities` - 活动表
- `orders` - 订单表

详见：`docs/数据库设计文档.md`

### MongoDB集合

- `stories` - 人生故事
- `story_comments` - 故事评论
- `ai_conversations` - AI对话记录
- `notifications` - 通知消息

## API文档

启动后端服务后访问：
- Swagger UI: http://localhost:3000/api-docs
- API JSON: http://localhost:3000/api-docs-json

详细接口设计见：`docs/API接口设计文档.md`

## 开发规范

### Git提交规范

使用 Conventional Commits 规范：

```
feat: 新功能
fix: 修复bug
docs: 文档更新
style: 代码格式调整
refactor: 重构
test: 测试
chore: 构建/工具链
```

示例：
```bash
git commit -m "feat(health): 添加血压记录功能"
git commit -m "fix(story): 修复图片上传失败问题"
```

### 代码规范

- ESLint + Prettier 自动格式化
- TypeScript 严格模式
- 提交前自动运行 lint 和 test

```bash
# 代码检查
npm run lint

# 自动修复
npm run lint:fix

# 运行测试
npm run test
```

## 部署

### 生产环境部署

```bash
# 1. 构建后端
cd backend
npm run build

# 2. 构建前端
cd frontend-elderly
npm run build:h5
npm run build:app

# 3. 使用Docker部署
docker-compose -f docker-compose.prod.yml up -d
```

详细部署方案见：`docs/部署运维方案.md`

## 测试

```bash
# 单元测试
npm run test

# e2e测试
npm run test:e2e

# 测试覆盖率
npm run test:cov
```

## 监控

- **应用监控**：http://localhost:3001 (Grafana)
- **日志查看**：`docker-compose logs -f api`
- **数据库监控**：Prisma Studio `npm run prisma:studio`

## 许可证

MIT License

## 联系方式

- 项目主页：https://github.com/yourusername/ElderlySupport
- 问题反馈：https://github.com/yourusername/ElderlySupport/issues
- 邮箱：support@elderlycare.com

---

**让我们一起，用科技温暖晚年生活！** 💖

