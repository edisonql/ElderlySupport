# 故事评论功能 API 文档

## 📋 功能概述

已成功为故事模块添加完整的评论功能，包括：
- ✅ 查看评论列表（支持分页）
- ✅ 创建评论（支持回复）
- ✅ 点赞评论
- ✅ 删除评论

---

## 🔧 已添加的文件

### 1. DTO 文件

#### `backend/src/modules/story/dto/create-comment.dto.ts`
```typescript
- content: string (必填，最多500字符)
- parentId?: string (可选，父评论ID，用于回复)
- images?: string[] (可选，图片URL列表)
```

#### `backend/src/modules/story/dto/query-comment.dto.ts`
```typescript
- page?: number (可选，默认1)
- limit?: number (可选，默认20)
- parentId?: string (可选，查询某条评论的回复)
```

### 2. Service 方法

#### `backend/src/modules/story/story.service.ts`

新增方法：
- `getComments(storyId, query)` - 获取评论列表
- `createComment(storyId, userId, dto)` - 创建评论
- `likeComment(storyId, commentId, userId)` - 点赞评论
- `deleteComment(commentId, userId)` - 删除评论
- `formatComment(comment)` - 格式化评论数据

### 3. Controller 路由

#### `backend/src/modules/story/story.controller.ts`

新增路由：
- `GET /api/v1/stories/:id/comments` - 获取评论列表
- `POST /api/v1/stories/:id/comments` - 创建评论
- `POST /api/v1/stories/:id/comments/:commentId/like` - 点赞评论
- `DELETE /api/v1/stories/:id/comments/:commentId` - 删除评论

---

## 📡 API 端点详情

### 1. 获取评论列表

**端点**: `GET /api/v1/stories/:id/comments`

**权限**: 公开（@Public()）

**查询参数**:
```typescript
{
  page?: number;      // 页码，默认1
  limit?: number;     // 每页数量，默认20
  parentId?: string;  // 父评论ID，用于查询回复
}
```

**响应示例**:
```json
{
  "message": "获取成功",
  "data": {
    "list": [
      {
        "id": "评论ID",
        "storyId": "故事ID",
        "userId": "用户ID",
        "parentId": "父评论ID（如果是回复）",
        "content": "评论内容",
        "images": ["图片URL"],
        "likeCount": 5,
        "status": 1,
        "createdAt": "2026-01-28T00:00:00.000Z",
        "updatedAt": "2026-01-28T00:00:00.000Z",
        "author": {
          "id": "用户ID",
          "nickname": "昵称",
          "avatar": "头像URL",
          "role": 1
        }
      }
    ],
    "total": 50,
    "page": 1,
    "limit": 20,
    "totalPages": 3
  }
}
```

---

### 2. 创建评论

**端点**: `POST /api/v1/stories/:id/comments`

**权限**: 需要登录

**请求体**:
```json
{
  "content": "这是一条评论",
  "parentId": "父评论ID（可选）",
  "images": ["图片URL1", "图片URL2"]
}
```

**响应示例**:
```json
{
  "message": "评论成功",
  "data": {
    "id": "新评论ID",
    "storyId": "故事ID",
    "userId": "当前用户ID",
    "content": "这是一条评论",
    "images": [],
    "likeCount": 0,
    "status": 1,
    "createdAt": "2026-01-28T00:00:00.000Z",
    "updatedAt": "2026-01-28T00:00:00.000Z",
    "author": {
      "id": "用户ID",
      "nickname": "昵称",
      "avatar": "头像URL",
      "role": 1
    }
  }
}
```

**业务逻辑**:
- ✅ 自动更新故事的 `commentCount` 计数
- ✅ 如果是回复，验证父评论是否存在
- ✅ 返回评论时包含作者信息

---

### 3. 点赞评论

**端点**: `POST /api/v1/stories/:id/comments/:commentId/like`

**权限**: 需要登录

**路径参数**:
- `id`: 故事ID
- `commentId`: 评论ID

**响应示例**:
```json
{
  "message": "点赞成功"
}
```

**业务逻辑**:
- ✅ 验证故事和评论都存在
- ✅ 自动增加评论的 `likeCount` 计数

---

### 4. 删除评论

**端点**: `DELETE /api/v1/stories/:id/comments/:commentId`

**权限**: 需要登录（仅评论作者可删除）

**路径参数**:
- `id`: 故事ID
- `commentId`: 评论ID

**响应示例**:
```json
{
  "message": "删除成功"
}
```

**业务逻辑**:
- ✅ 验证评论是否属于当前用户
- ✅ 软删除（status = 2）
- ✅ 自动减少故事的 `commentCount` 计数

---

## 🗄️ 数据库 Schema

### Comment 集合（MongoDB）

```typescript
{
  _id: ObjectId,
  storyId: string,           // 故事ID
  userId: string,            // 评论用户ID
  parentId?: string,         // 父评论ID（回复功能）
  content: string,           // 评论内容
  images: string[],          // 图片URL列表
  likeCount: number,         // 点赞数
  status: number,            // 状态: 1正常, 2已删除
  deletedAt?: Date,          // 删除时间
  createdAt: Date,           // 创建时间
  updatedAt: Date            // 更新时间
}
```

**索引**:
- `storyId` (索引)
- `userId` (索引)

---

## 🔐 权限控制

| 端点 | 权限 | 说明 |
|------|------|------|
| GET /comments | 公开 | 任何人都可以查看评论 |
| POST /comments | 需登录 | 需要用户认证 |
| POST /comments/:id/like | 需登录 | 需要用户认证 |
| DELETE /comments/:id | 需登录 + 所有者 | 只能删除自己的评论 |

---

## ✅ 测试检查清单

### 1. 基本功能测试

```bash
# 1. 获取评论列表（公开访问）
curl -X GET "http://localhost:3000/api/v1/stories/{storyId}/comments?page=1&limit=10"

# 2. 创建评论（需要 Token）
curl -X POST "http://localhost:3000/api/v1/stories/{storyId}/comments" \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "测试评论"
  }'

# 3. 创建回复（需要 Token）
curl -X POST "http://localhost:3000/api/v1/stories/{storyId}/comments" \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "回复评论",
    "parentId": "{commentId}"
  }'

# 4. 点赞评论（需要 Token）
curl -X POST "http://localhost:3000/api/v1/stories/{storyId}/comments/{commentId}/like" \
  -H "Authorization: Bearer {token}"

# 5. 删除评论（需要 Token）
curl -X DELETE "http://localhost:3000/api/v1/stories/{storyId}/comments/{commentId}" \
  -H "Authorization: Bearer {token}"
```

### 2. 边界情况测试

- ✅ 评论不存在的故事（应返回 404）
- ✅ 回复不存在的评论（应返回 404）
- ✅ 删除别人的评论（应返回 403）
- ✅ 评论内容超过 500 字符（应返回 400）
- ✅ 空评论内容（应返回 400）

### 3. 计数器测试

- ✅ 创建评论后，故事的 `commentCount` 增加
- ✅ 删除评论后，故事的 `commentCount` 减少
- ✅ 点赞评论后，评论的 `likeCount` 增加

---

## 🚀 部署状态

- ✅ 代码已提交
- ✅ 服务已重启
- ✅ 路由已注册
- ✅ 无编译错误
- ✅ 无 Linter 错误

**服务日志确认**:
```
Mapped {/api/v1/stories/:id/comments, GET} route
Mapped {/api/v1/stories/:id/comments, POST} route
Mapped {/api/v1/stories/:id/comments/:commentId/like, POST} route
Mapped {/api/v1/stories/:id/comments/:commentId, DELETE} route
```

---

## 📝 前端集成说明

前端 API 调用（已存在于 `frontend-elderly/src/common/api.js`）：

```javascript
// 获取评论列表
api.story.comments(storyId, { page: 1, limit: 10 })

// 创建评论
api.story.addComment(storyId, { content: '评论内容' })

// 点赞评论
api.story.likeComment(storyId, commentId)
```

**前端现在可以正常调用这些 API，不会再出现 404 错误！** ✅

---

## 🐛 问题修复记录

### 问题
前端点击故事查看评论时报错：
```
加载评论失败: Error: Cannot GET /api/v1/stories/69770541a0cd8589b2cd3d41/comments
```

### 原因
后端虽然有 Comment Schema 和 Model，但没有实现评论相关的业务逻辑和 API 路由。

### 解决方案
1. 创建 `CreateCommentDto` 和 `QueryCommentDto`
2. 在 `StoryService` 中实现 5 个评论相关方法
3. 在 `StoryController` 中添加 4 个评论路由
4. 重启服务应用更改

### 修复时间
2026-01-28

---

## 📞 联系方式

如有问题，请查看：
- 后端日志: `docker-compose logs -f api`
- MongoDB 数据: `docker exec -it elderlycare-mongo mongosh`
- API 文档: http://localhost:3000/api-docs

---

**状态**: ✅ 已完成并部署
**版本**: 1.0.0
**更新时间**: 2026-01-28
