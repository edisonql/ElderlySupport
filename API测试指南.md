# API 测试指南

## 🚀 快速测试所有功能

### 准备工作
```bash
# 1. 确保所有服务正在运行
cd /Users/linqi/Documents/trae_projects/ElderlySupport
docker-compose ps

# 2. 查看服务日志（可选）
docker-compose logs -f api
```

---

## 1. 认证模块测试

### 1.1 发送验证码
```bash
curl -X POST http://localhost:3000/api/v1/auth/send-code \
  -H "Content-Type: application/json" \
  -d '{"phone":"13800138001"}'
```

**查看验证码（在日志中）**：
```bash
docker-compose logs api | grep "验证码" | tail -1
```

### 1.2 用户注册
```bash
# 替换 CODE 为上一步获取的验证码
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "phone":"13800138001",
    "code":"CODE",
    "nickname":"测试用户",
    "role":1
  }' | jq .
```

**保存返回的 Token**（后续请求需要）

### 1.3 用户登录
```bash
# 1. 先发送验证码
curl -X POST http://localhost:3000/api/v1/auth/send-code \
  -H "Content-Type: application/json" \
  -d '{"phone":"13800138001"}'

# 2. 使用验证码登录
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "phone":"13800138001",
    "code":"CODE"
  }' | jq .
```

---

## 2. 故事模块测试

### 设置 Token（使用上面获取的 Token）
```bash
export TOKEN="你的JWT_TOKEN"
```

### 2.1 创建故事
```bash
curl -X POST http://localhost:3000/api/v1/stories \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "title":"童年的记忆",
    "content":"记得小时候，我们村子里有一条清澈的小河，每到夏天，小伙伴们就会一起去河里游泳、抓鱼...",
    "tags":["童年","回忆","乡村"],
    "privacy":1
  }' | jq .
```

### 2.2 创建带图片的故事
```bash
curl -X POST http://localhost:3000/api/v1/stories \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "title":"我的家庭照片",
    "content":"这是我们一家人在春节的合影",
    "images":["https://example.com/photo1.jpg","https://example.com/photo2.jpg"],
    "tags":["家庭","春节"],
    "privacy":2
  }' | jq .
```

### 2.3 获取故事列表
```bash
# 获取所有公开故事（无需认证）
curl http://localhost:3000/api/v1/stories?page=1&limit=10 | jq .

# 按用户筛选
curl "http://localhost:3000/api/v1/stories?userId=1&page=1&limit=10" | jq .

# 按标签筛选
curl "http://localhost:3000/api/v1/stories?tag=童年&page=1&limit=10" | jq .
```

### 2.4 获取故事详情
```bash
# 替换 STORY_ID 为实际的故事ID
curl http://localhost:3000/api/v1/stories/STORY_ID | jq .
```

### 2.5 更新故事
```bash
curl -X PATCH http://localhost:3000/api/v1/stories/STORY_ID \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "title":"更新后的标题",
    "content":"更新后的内容",
    "tags":["新标签"]
  }' | jq .
```

### 2.6 点赞故事
```bash
curl -X POST http://localhost:3000/api/v1/stories/STORY_ID/like \
  -H "Authorization: Bearer $TOKEN" | jq .
```

### 2.7 删除故事
```bash
curl -X DELETE http://localhost:3000/api/v1/stories/STORY_ID \
  -H "Authorization: Bearer $TOKEN" | jq .
```

---

## 3. AI 陪伴模块测试

### 3.1 开始新对话
```bash
curl -X POST http://localhost:3000/api/v1/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message":"你好，今天天气真不错"
  }' | jq .
```

**保存返回的 conversationId**

### 3.2 继续对话
```bash
curl -X POST http://localhost:3000/api/v1/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message":"我想聊聊我的童年趣事",
    "conversationId":"CONVERSATION_ID"
  }' | jq .
```

### 3.3 多轮对话示例
```bash
# 第1轮
curl -X POST http://localhost:3000/api/v1/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"message":"你好，我是张大爷"}' | jq .

# 第2轮（使用返回的conversationId）
curl -X POST http://localhost:3000/api/v1/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message":"我今年70岁了",
    "conversationId":"CONVERSATION_ID"
  }' | jq .

# 第3轮
curl -X POST http://localhost:3000/api/v1/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message":"有时候感到很孤独",
    "conversationId":"CONVERSATION_ID"
  }' | jq .
```

### 3.4 获取对话列表
```bash
curl http://localhost:3000/api/v1/ai/conversations?page=1&limit=10 \
  -H "Authorization: Bearer $TOKEN" | jq .
```

### 3.5 获取对话详情
```bash
curl http://localhost:3000/api/v1/ai/conversations/CONVERSATION_ID \
  -H "Authorization: Bearer $TOKEN" | jq .
```

### 3.6 结束对话
```bash
curl -X POST http://localhost:3000/api/v1/ai/conversations/CONVERSATION_ID/end \
  -H "Authorization: Bearer $TOKEN" | jq .
```

---

## 4. 健康检查

### 4.1 检查API服务状态
```bash
curl http://localhost:3000/api/v1/health | jq .
```

### 4.2 检查根路径
```bash
curl http://localhost:3000/api/v1 | jq .
```

---

## 5. 完整测试流程脚本

### 保存为 test-api.sh
```bash
#!/bin/bash

echo "=========================================="
echo "长者伴 API 完整测试流程"
echo "=========================================="

BASE_URL="http://localhost:3000/api/v1"

# 1. 发送验证码
echo -e "\n1. 发送验证码..."
curl -X POST $BASE_URL/auth/send-code \
  -H "Content-Type: application/json" \
  -d '{"phone":"13900139000"}' \
  -s | jq .

# 等待查看验证码
echo -e "\n请查看Docker日志获取验证码："
echo "docker-compose logs api | grep '验证码' | tail -1"
echo -e "\n按回车继续..."
read

# 2. 注册用户
echo -e "\n2. 注册用户..."
echo "请输入验证码："
read CODE

REGISTER_RESULT=$(curl -X POST $BASE_URL/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"phone\":\"13900139000\",\"code\":\"$CODE\",\"nickname\":\"测试老人\",\"role\":1}" \
  -s)

echo $REGISTER_RESULT | jq .

TOKEN=$(echo $REGISTER_RESULT | jq -r '.data.token')
echo -e "\nToken: $TOKEN"

# 3. 创建故事
echo -e "\n3. 创建故事..."
STORY_RESULT=$(curl -X POST $BASE_URL/stories \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "title":"我的童年",
    "content":"这是一段美好的回忆...",
    "tags":["童年","回忆"]
  }' \
  -s)

echo $STORY_RESULT | jq .

STORY_ID=$(echo $STORY_RESULT | jq -r '.data.id')
echo -e "\n故事ID: $STORY_ID"

# 4. 获取故事列表
echo -e "\n4. 获取故事列表..."
curl $BASE_URL/stories?page=1&limit=10 -s | jq .

# 5. AI聊天
echo -e "\n5. 开始AI对话..."
CHAT_RESULT=$(curl -X POST $BASE_URL/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"message":"你好，我想和你聊聊天"}' \
  -s)

echo $CHAT_RESULT | jq .

CONVERSATION_ID=$(echo $CHAT_RESULT | jq -r '.data.conversationId')
echo -e "\n对话ID: $CONVERSATION_ID"

# 6. 继续对话
echo -e "\n6. 继续对话..."
curl -X POST $BASE_URL/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d "{\"message\":\"能陪我聊聊童年的事情吗？\",\"conversationId\":\"$CONVERSATION_ID\"}" \
  -s | jq .

# 7. 获取对话列表
echo -e "\n7. 获取对话列表..."
curl $BASE_URL/ai/conversations?page=1&limit=10 \
  -H "Authorization: Bearer $TOKEN" \
  -s | jq .

echo -e "\n=========================================="
echo "测试完成！"
echo "=========================================="
```

### 运行测试脚本
```bash
chmod +x test-api.sh
./test-api.sh
```

---

## 6. 常见问题

### Q1: 提示 "请先登录"
**A**: Token 过期或无效，请重新登录获取新的 Token

### Q2: 提示 "验证码错误或已过期"
**A**: 
- 验证码有效期5分钟
- 每个验证码只能使用一次
- 重新发送验证码

### Q3: MongoDB 连接错误
**A**: 
```bash
# 检查MongoDB服务状态
docker-compose ps mongo

# 重启MongoDB
docker-compose restart mongo

# 重启API服务
docker-compose restart api
```

### Q4: 无法创建故事
**A**: 
- 检查是否携带了有效的 Token
- 检查请求体格式是否正确
- 查看后端日志：`docker-compose logs -f api`

### Q5: AI 回复异常
**A**: 当前使用开发模式的模拟回复，生产环境需要配置讯飞星火 API

---

## 7. Postman 导入

### 创建 Postman Collection
1. 打开 Postman
2. 新建 Collection：长者伴 API
3. 添加环境变量：
   - `base_url`: http://localhost:3000/api/v1
   - `token`: (登录后自动设置)

### 导入请求示例

**1. 发送验证码**
- Method: POST
- URL: `{{base_url}}/auth/send-code`
- Body:
```json
{
  "phone": "13800138000"
}
```

**2. 注册**
- Method: POST
- URL: `{{base_url}}/auth/register`
- Body:
```json
{
  "phone": "13800138000",
  "code": "123456",
  "nickname": "测试用户",
  "role": 1
}
```
- Tests（自动保存Token）:
```javascript
if (pm.response.code === 201) {
    const jsonData = pm.response.json();
    pm.environment.set("token", jsonData.data.token);
}
```

**3. 创建故事**
- Method: POST
- URL: `{{base_url}}/stories`
- Headers: `Authorization: Bearer {{token}}`
- Body:
```json
{
  "title": "我的故事",
  "content": "内容...",
  "tags": ["标签1"]
}
```

---

## 8. 性能测试

### 使用 Apache Bench
```bash
# 测试健康检查接口
ab -n 1000 -c 10 http://localhost:3000/api/v1/health

# 测试故事列表接口
ab -n 1000 -c 10 http://localhost:3000/api/v1/stories?page=1&limit=10
```

### 使用 wrk
```bash
# 安装 wrk
brew install wrk  # macOS

# 运行压力测试
wrk -t12 -c400 -d30s http://localhost:3000/api/v1/stories
```

---

## 9. 调试技巧

### 查看实时日志
```bash
# 所有服务日志
docker-compose logs -f

# 只看 API 日志
docker-compose logs -f api

# 只看错误日志
docker-compose logs api | grep ERROR
```

### 进入容器调试
```bash
# 进入 API 容器
docker-compose exec api sh

# 进入 MongoDB 容器
docker-compose exec mongo mongosh -u root -p mongo123

# 进入 PostgreSQL 容器
docker-compose exec postgres psql -U postgres -d elderlycare
```

### 数据库查询
```bash
# PostgreSQL - 查看用户
docker-compose exec postgres psql -U postgres -d elderlycare \
  -c "SELECT id, phone, nickname, role FROM users;"

# MongoDB - 查看故事
docker-compose exec mongo mongosh -u root -p mongo123 elderlycare \
  --eval "db.stories.find().pretty()"

# MongoDB - 查看AI对话
docker-compose exec mongo mongosh -u root -p mongo123 elderlycare \
  --eval "db.ai_conversations.find().pretty()"
```

---

**祝测试顺利！🎉**

