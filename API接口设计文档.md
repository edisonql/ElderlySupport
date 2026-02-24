# API接口设计文档

> 项目：长者伴（ElderlySupport）  
> 日期：2026-01-11  
> API版本：v1  
> 架构：RESTful + GraphQL（可选）

---

## 目录
1. [接口规范](#1-接口规范)
2. [三端架构](#2-三端架构)
3. [C端接口（老人端）](#3-c端接口老人端)
4. [B端接口（商户/服务人员端）](#4-b端接口商户服务人员端)
5. [家人端接口](#5-家人端接口)
6. [通用接口](#6-通用接口)
7. [WebSocket实时接口](#7-websocket实时接口)
8. [错误码定义](#8-错误码定义)

---

## 1. 接口规范

### 1.1 基础规范

**Base URL**
```
开发环境：https://dev-api.elderlycare.com/v1
测试环境：https://test-api.elderlycare.com/v1
生产环境：https://api.elderlycare.com/v1
```

**请求格式**
```
Content-Type: application/json
Authorization: Bearer {token}
X-Client-Type: app | web | mini-program
X-Client-Version: 1.0.0
X-Device-Id: {device_id}
```

**响应格式**
```json
{
  "code": 0,              // 0表示成功，其他表示错误
  "message": "success",   // 提示信息
  "data": {},            // 业务数据
  "timestamp": 1705123456789  // 服务器时间戳
}
```

**分页格式**
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "list": [],           // 数据列表
    "total": 100,         // 总数
    "page": 1,            // 当前页
    "pageSize": 20,       // 每页数量
    "hasMore": true       // 是否有更多
  }
}
```

### 1.2 HTTP状态码

| 状态码 | 说明 |
|--------|------|
| 200 | 成功 |
| 201 | 创建成功 |
| 204 | 删除成功（无内容返回） |
| 400 | 请求参数错误 |
| 401 | 未授权（需要登录） |
| 403 | 禁止访问（权限不足） |
| 404 | 资源不存在 |
| 429 | 请求过于频繁 |
| 500 | 服务器内部错误 |

### 1.3 业务错误码

| 错误码 | 说明 |
|--------|------|
| 0 | 成功 |
| 1001 | 参数错误 |
| 1002 | Token失效 |
| 1003 | 权限不足 |
| 2001 | 用户不存在 |
| 2002 | 密码错误 |
| 2003 | 验证码错误 |
| 3001 | 订单不存在 |
| 3002 | 订单状态错误 |
| 3003 | 支付失败 |
| 4001 | 服务人员不可用 |
| 4002 | 时间段已被预约 |
| 5001 | 资源不存在 |
| 9999 | 系统错误 |

---

## 2. 三端架构

### 2.1 系统架构

```
┌─────────────────────────────────────────────────┐
│                 API Gateway                      │
│            (Nginx + NestJS Gateway)              │
└─────────────────────────────────────────────────┘
                      ↓
    ┌─────────────────┼─────────────────┐
    ↓                 ↓                 ↓
┌─────────┐      ┌─────────┐      ┌─────────┐
│ C端接口  │      │ B端接口  │      │家人端接口│
│(老人)    │      │(商户)    │      │(微信小程序)│
└─────────┘      └─────────┘      └─────────┘
    ↓                 ↓                 ↓
┌─────────────────────────────────────────────────┐
│              Business Services                   │
│  用户服务 | 健康服务 | 社交服务 | 订单服务 | AI服务│
└─────────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────┐
│         Data Layer (PG + Mongo + Redis)         │
└─────────────────────────────────────────────────┘
```

### 2.2 三端功能对比

| 功能模块 | C端（老人） | B端（商户） | 家人端 |
|---------|-----------|-----------|--------|
| 用户认证 | ✅ 手机号/人脸 | ✅ 账号/审核 | ✅ 关联老人 |
| 健康管理 | ✅ 记录/查看 | ❌ | ✅ 查看 |
| 人生故事 | ✅ 发布/编辑 | ❌ | ✅ 查看/评论 |
| 社交圈子 | ✅ 加入/互动 | ❌ | ✅ 查看 |
| AI陪伴 | ✅ 对话 | ❌ | ✅ 查看记录 |
| 生活服务 | ✅ 预约/评价 | ✅ 接单/服务 | ✅ 代为预约 |
| 服务发布 | ❌ | ✅ 发布/管理 | ❌ |
| 订单管理 | ✅ 我的订单 | ✅ 接单/完成 | ✅ 查看 |
| 收益管理 | ❌ | ✅ 账单/提现 | ❌ |
| 数据统计 | ✅ 健康趋势 | ✅ 业绩统计 | ✅ 关怀报告 |

---

## 3. C端接口（老人端）

### 3.1 用户模块

#### 3.1.1 发送验证码
```
POST /api/v1/auth/send-code

Request:
{
  "phone": "13800138000",
  "type": "login"  // login登录, register注册
}

Response:
{
  "code": 0,
  "message": "验证码已发送",
  "data": {
    "expireIn": 60  // 60秒后过期
  }
}
```

#### 3.1.2 登录/注册
```
POST /api/v1/auth/login

Request:
{
  "phone": "13800138000",
  "code": "123456"
}

Response:
{
  "code": 0,
  "message": "登录成功",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 123,
      "phone": "13800138000",
      "nickname": "王大爷",
      "avatar": "https://...",
      "age": 78,
      "gender": 1,
      "role": 1,  // 1老人, 2家人, 3服务人员
      "isNewUser": false
    },
    "settings": {
      "fontSize": 2,
      "voiceSpeed": 2,
      "nightMode": false
    }
  }
}
```

#### 3.1.3 获取用户信息
```
GET /api/v1/user/profile

Response:
{
  "code": 0,
  "data": {
    "id": 123,
    "phone": "13800138000",
    "nickname": "王大爷",
    "avatar": "https://...",
    "realName": "王建国",
    "gender": 1,
    "birthDate": "1948-05-20",
    "age": 78,
    "address": "北京市朝阳区...",
    "bio": "退休教师，喜欢下棋和书法",
    "city": "北京市",
    "vipLevel": 0,
    "stats": {
      "storyCount": 36,
      "healthRecordCount": 128,
      "orderCount": 15
    }
  }
}
```

#### 3.1.4 更新用户信息
```
PUT /api/v1/user/profile

Request:
{
  "nickname": "王大爷",
  "avatar": "https://...",
  "bio": "热爱生活的老年人"
}

Response:
{
  "code": 0,
  "message": "更新成功"
}
```

#### 3.1.5 更新设置
```
PUT /api/v1/user/settings

Request:
{
  "fontSize": 3,
  "voiceSpeed": 2,
  "nightMode": false,
  "medicineReminder": true,
  "activityReminder": true
}

Response:
{
  "code": 0,
  "message": "设置已保存"
}
```

---

### 3.2 健康管理模块

#### 3.2.1 记录健康数据
```
POST /api/v1/health/records

Request:
{
  "recordType": "blood_pressure",  // blood_pressure, blood_sugar, weight
  "data": {
    "systolic": 118,
    "diastolic": 75,
    "unit": "mmHg"
  },
  "measureTime": "2026-01-11T08:30:00Z",
  "measureState": "rest",  // rest, active, after_medicine
  "note": "早上起床后测量"
}

Response:
{
  "code": 0,
  "message": "记录成功",
  "data": {
    "id": 12345,
    "isAbnormal": false,
    "abnormalLevel": null,
    "suggestion": "您的血压正常，继续保持良好的生活习惯"
  }
}
```

#### 3.2.2 获取健康记录列表
```
GET /api/v1/health/records?recordType=blood_pressure&startDate=2026-01-01&endDate=2026-01-11&page=1&pageSize=20

Response:
{
  "code": 0,
  "data": {
    "list": [
      {
        "id": 12345,
        "recordType": "blood_pressure",
        "data": {
          "systolic": 118,
          "diastolic": 75
        },
        "measureTime": "2026-01-11T08:30:00Z",
        "isAbnormal": false,
        "note": "早上起床后测量"
      }
    ],
    "total": 128,
    "page": 1,
    "pageSize": 20
  }
}
```

#### 3.2.3 获取健康趋势
```
GET /api/v1/health/trend?recordType=blood_pressure&days=7

Response:
{
  "code": 0,
  "data": {
    "recordType": "blood_pressure",
    "days": 7,
    "records": [
      {
        "date": "2026-01-05",
        "avgSystolic": 120,
        "avgDiastolic": 78,
        "count": 2
      },
      {
        "date": "2026-01-06",
        "avgSystolic": 118,
        "avgDiastolic": 75,
        "count": 2
      }
    ],
    "analysis": {
      "trend": "stable",  // rising, falling, stable
      "avgValue": "119/76",
      "maxValue": "135/82",
      "minValue": "115/72",
      "suggestion": "血压控制良好，继续保持"
    }
  }
}
```

#### 3.2.4 添加药品
```
POST /api/v1/health/medicines

Request:
{
  "name": "降压药",
  "dosage": "1片",
  "frequency": "每日3次",
  "usage": "饭后服用",
  "reminderTimes": ["08:00", "12:00", "18:00"],
  "startDate": "2026-01-01",
  "endDate": null,  // null表示长期服用
  "note": "注意监测血压",
  "image": "https://..."
}

Response:
{
  "code": 0,
  "message": "添加成功",
  "data": {
    "id": 456
  }
}
```

#### 3.2.5 记录用药
```
POST /api/v1/health/medicine-records

Request:
{
  "medicineId": 456,
  "plannedTime": "2026-01-11T08:00:00Z",
  "actualTime": "2026-01-11T08:05:00Z",
  "status": 1,  // 0未服用, 1已服用, 2已跳过
  "note": ""
}

Response:
{
  "code": 0,
  "message": "记录成功"
}
```

---

### 3.3 人生故事模块

#### 3.3.1 发布故事
```
POST /api/v1/stories

Request:
{
  "title": "今天和老伙计下棋",
  "content": "今天天气真好，我和老李在公园下了一盘棋...",
  "contentType": "mixed",  // text, audio, image, mixed
  "images": [
    {
      "url": "https://oss.example.com/story/123.jpg",
      "width": 1080,
      "height": 1920
    }
  ],
  "audio": {
    "url": "https://oss.example.com/story/123.mp3",
    "duration": 180
  },
  "location": {
    "province": "北京市",
    "city": "北京市",
    "district": "朝阳区",
    "address": "人民公园",
    "longitude": 116.407526,
    "latitude": 39.904030
  },
  "tags": ["下棋", "公园", "老友"],
  "storyTime": "2026-01-10T14:30:00Z",
  "privacy": 1  // 0私密, 1家人可见, 2公开
}

Response:
{
  "code": 0,
  "message": "发布成功",
  "data": {
    "id": "65a1b2c3d4e5f6789012",
    "aiOptimized": true,
    "aiSummary": "今天与老友下棋的美好时光"
  }
}
```

#### 3.3.2 获取故事列表
```
GET /api/v1/stories?userId=123&page=1&pageSize=10

Response:
{
  "code": 0,
  "data": {
    "list": [
      {
        "id": "65a1b2c3d4e5f6789012",
        "userId": 123,
        "user": {
          "id": 123,
          "nickname": "王大爷",
          "avatar": "https://..."
        },
        "title": "今天和老伙计下棋",
        "content": "今天天气真好...",
        "images": [...],
        "audio": {...},
        "location": {...},
        "tags": ["下棋", "公园"],
        "storyTime": "2026-01-10T14:30:00Z",
        "privacy": 1,
        "stats": {
          "viewCount": 89,
          "likeCount": 12,
          "commentCount": 5
        },
        "isLiked": false,
        "publishedAt": "2026-01-10T15:00:00Z"
      }
    ],
    "total": 36,
    "page": 1,
    "pageSize": 10
  }
}
```

#### 3.3.3 获取故事详情
```
GET /api/v1/stories/:id

Response:
{
  "code": 0,
  "data": {
    "id": "65a1b2c3d4e5f6789012",
    // ... 完整故事信息
    "comments": [
      {
        "id": "65a1b2c3d4e5f6789013",
        "userId": 234,
        "user": {
          "id": 234,
          "nickname": "小明",
          "avatar": "https://..."
        },
        "content": "爸爸今天看起来很开心呀！",
        "likeCount": 3,
        "isLiked": false,
        "createdAt": "2026-01-10T16:00:00Z",
        "replies": []
      }
    ]
  }
}
```

#### 3.3.4 评论故事
```
POST /api/v1/stories/:id/comments

Request:
{
  "content": "爸爸今天看起来很开心呀！",
  "images": [],
  "parentId": null,  // 回复评论时填写
  "replyToUserId": null
}

Response:
{
  "code": 0,
  "message": "评论成功",
  "data": {
    "id": "65a1b2c3d4e5f6789013"
  }
}
```

---

### 3.4 社交圈子模块

#### 3.4.1 搜索/推荐小组
```
GET /api/v1/groups?keyword=广场舞&city=北京&category=dance&page=1&pageSize=10

Response:
{
  "code": 0,
  "data": {
    "list": [
      {
        "id": 123,
        "name": "广场舞爱好者",
        "description": "每周三、五晚上一起跳广场舞",
        "coverImage": "https://...",
        "category": "dance",
        "city": "北京市",
        "district": "朝阳区",
        "address": "人民公园东门",
        "distance": 500,  // 距离（米）
        "tags": ["每周三晚上", "人民公园"],
        "memberCount": 328,
        "creator": {
          "id": 456,
          "nickname": "张阿姨",
          "avatar": "https://..."
        },
        "isJoined": false,
        "needApprove": true
      }
    ],
    "total": 25,
    "page": 1,
    "pageSize": 10
  }
}
```

#### 3.4.2 加入小组
```
POST /api/v1/groups/:id/join

Request:
{
  "applyReason": "我也喜欢跳广场舞，希望加入"
}

Response:
{
  "code": 0,
  "message": "申请已提交，等待审核",
  "data": {
    "status": 0  // 0待审核, 1已通过
  }
}
```

#### 3.4.3 获取小组详情
```
GET /api/v1/groups/:id

Response:
{
  "code": 0,
  "data": {
    "id": 123,
    "name": "广场舞爱好者",
    "description": "...",
    "coverImage": "...",
    "category": "dance",
    "memberCount": 328,
    "postCount": 156,
    "activityCount": 12,
    "creator": {...},
    "isJoined": true,
    "myRole": 1,  // 1普通成员, 2管理员, 3组长
    "recentActivities": [...],
    "recentPosts": [...]
  }
}
```

#### 3.4.4 发布动态
```
POST /api/v1/groups/:id/posts

Request:
{
  "content": "今天的广场舞学习视频分享给大家",
  "images": ["https://..."],
  "video": {
    "url": "https://...",
    "cover": "https://...",
    "duration": 300
  },
  "topics": ["广场舞", "教学"]
}

Response:
{
  "code": 0,
  "message": "发布成功",
  "data": {
    "id": "65a1b2c3d4e5f6789014"
  }
}
```

#### 3.4.5 获取活动列表
```
GET /api/v1/activities?groupId=123&status=1&page=1&pageSize=10

Response:
{
  "code": 0,
  "data": {
    "list": [
      {
        "id": 789,
        "groupId": 123,
        "title": "本周三广场舞交流会",
        "description": "...",
        "coverImage": "...",
        "startTime": "2026-01-15T19:00:00Z",
        "endTime": "2026-01-15T20:30:00Z",
        "location": "人民公园东门广场",
        "maxParticipants": 50,
        "participantCount": 23,
        "isFree": true,
        "status": 1,  // 0已取消, 1报名中, 2进行中, 3已结束
        "isJoined": false
      }
    ]
  }
}
```

#### 3.4.6 报名活动
```
POST /api/v1/activities/:id/join

Response:
{
  "code": 0,
  "message": "报名成功"
}
```

---

### 3.5 生活服务模块

#### 3.5.1 获取服务分类
```
GET /api/v1/services/categories

Response:
{
  "code": 0,
  "data": [
    {
      "category": "escort",
      "name": "陪诊服务",
      "icon": "https://...",
      "description": "专业陪诊，全程照护"
    },
    {
      "category": "meal",
      "name": "约饭送餐",
      "icon": "https://...",
      "description": "营养配餐，送餐到家"
    }
  ]
}
```

#### 3.5.2 搜索服务人员
```
GET /api/v1/service-providers?category=escort&city=北京&sortBy=rating&page=1&pageSize=10

Response:
{
  "code": 0,
  "data": {
    "list": [
      {
        "id": 1001,
        "realName": "王师傅",
        "gender": 1,
        "age": 45,
        "avatar": "https://...",
        "serviceCategories": ["escort", "transport"],
        "yearsExperience": 5,
        "introduction": "从业5年，熟悉市内各大医院...",
        "certificates": [
          {
            "name": "护工证",
            "image": "https://..."
          }
        ],
        "rating": 5.0,
        "serviceCount": 156,
        "goodReviewRate": 100.0,
        "recentReviews": [...]
      }
    ]
  }
}
```

#### 3.5.3 创建订单
```
POST /api/v1/orders

Request:
{
  "serviceId": 1,
  "providerId": 1001,
  "serviceTime": "2026-01-12T09:00:00Z",
  "serviceLocation": "北京市人民医院",
  "serviceDetail": {
    "hospital": "市人民医院",
    "department": "心血管内科",
    "accompanyItems": ["挂号", "就诊", "取药"]
  },
  "specialRequirements": "需要帮忙记录医嘱",
  "contactName": "王大爷",
  "contactPhone": "13800138000"
}

Response:
{
  "code": 0,
  "message": "订单创建成功",
  "data": {
    "orderId": 10001,
    "orderNo": "ES202601110001",
    "originalPrice": 80.00,
    "discountAmount": 10.00,
    "finalPrice": 70.00,
    "status": 0  // 0待支付
  }
}
```

#### 3.5.4 支付订单
```
POST /api/v1/orders/:id/pay

Request:
{
  "paymentMethod": "wechat"  // wechat, alipay, balance
}

Response:
{
  "code": 0,
  "message": "请求成功",
  "data": {
    "paymentNo": "PAY202601110001",
    "paymentData": {
      // 微信/支付宝支付参数
      "appId": "...",
      "timeStamp": "...",
      "nonceStr": "...",
      "package": "...",
      "signType": "...",
      "paySign": "..."
    }
  }
}
```

#### 3.5.5 获取订单列表
```
GET /api/v1/orders?status=2&page=1&pageSize=10

Response:
{
  "code": 0,
  "data": {
    "list": [
      {
        "id": 10001,
        "orderNo": "ES202601110001",
        "service": {
          "id": 1,
          "name": "陪诊服务",
          "category": "escort"
        },
        "provider": {
          "id": 1001,
          "realName": "王师傅",
          "avatar": "https://...",
          "phone": "138****6666"
        },
        "serviceTime": "2026-01-12T09:00:00Z",
        "serviceLocation": "市人民医院",
        "finalPrice": 70.00,
        "status": 2,  // 待服务
        "createdAt": "2026-01-11T10:00:00Z"
      }
    ]
  }
}
```

#### 3.5.6 评价订单
```
POST /api/v1/orders/:id/review

Request:
{
  "rating": 5,
  "content": "王师傅非常专业，全程照顾周到",
  "images": ["https://..."],
  "serviceAttitude": 5,
  "professionalism": 5,
  "punctuality": 5,
  "isAnonymous": false
}

Response:
{
  "code": 0,
  "message": "评价成功"
}
```

---

### 3.6 AI陪伴模块

#### 3.6.1 创建对话会话
```
POST /api/v1/ai/conversations

Response:
{
  "code": 0,
  "data": {
    "sessionId": "session_20260111_123_abc",
    "greeting": "王大爷您好，我是小伴～有什么可以帮您的吗？"
  }
}
```

#### 3.6.2 发送消息（Stream流式返回）
```
POST /api/v1/ai/conversations/:sessionId/messages

Request:
{
  "content": "我今天有点不开心",
  "type": "text"  // text, voice
}

Response (SSE流式):
data: {"type": "token", "content": "能"}
data: {"type": "token", "content": "理解"}
data: {"type": "token", "content": "您的"}
data: {"type": "token", "content": "心情"}
data: {"type": "done", "messageId": "msg_123"}

或 (非流式):
{
  "code": 0,
  "data": {
    "messageId": "msg_123",
    "content": "能理解您的心情。跟我说说，发生什么事了吗？",
    "emotion": "concerned",
    "suggestedActions": [
      {
        "type": "call_family",
        "text": "要不要我提醒家人给您打电话？"
      }
    ]
  }
}
```

#### 3.6.3 获取对话历史
```
GET /api/v1/ai/conversations/:sessionId/messages?page=1&pageSize=20

Response:
{
  "code": 0,
  "data": {
    "list": [
      {
        "role": "user",
        "content": "我今天有点不开心",
        "timestamp": "2026-01-11T14:00:00Z"
      },
      {
        "role": "assistant",
        "content": "能理解您的心情...",
        "timestamp": "2026-01-11T14:00:02Z"
      }
    ]
  }
}
```

#### 3.6.4 语音合成
```
POST /api/v1/ai/tts

Request:
{
  "text": "您好，这是要转换的文字",
  "voiceType": "female_warm",
  "speed": 1.0
}

Response:
{
  "code": 0,
  "data": {
    "audioUrl": "https://oss.example.com/tts/abc123.mp3",
    "duration": 5
  }
}
```

#### 3.6.5 语音识别
```
POST /api/v1/ai/asr

Request (multipart/form-data):
{
  "audio": <File>,
  "format": "mp3"
}

Response:
{
  "code": 0,
  "data": {
    "text": "我今天有点不开心",
    "confidence": 0.95
  }
}
```

---

## 4. B端接口（商户/服务人员端）

### 4.1 商户认证模块

#### 4.1.1 注册服务人员
```
POST /api/v1/provider/register

Request:
{
  "phone": "13900139000",
  "code": "123456",
  "realName": "王师傅",
  "gender": 1,
  "age": 45,
  "idCard": "110101197901011234",  // 将加密存储
  "serviceCategories": ["escort", "transport"],
  "yearsExperience": 5,
  "introduction": "从业5年，熟悉市内各大医院...",
  "certificates": [
    {
      "name": "护工证",
      "image": "https://..."
    },
    {
      "name": "急救证",
      "image": "https://..."
    }
  ],
  "serviceCities": ["北京市"]
}

Response:
{
  "code": 0,
  "message": "注册成功，等待审核",
  "data": {
    "id": 1001,
    "status": 0  // 0待审核
  }
}
```

#### 4.1.2 获取认证状态
```
GET /api/v1/provider/verify-status

Response:
{
  "code": 0,
  "data": {
    "id": 1001,
    "status": 1,  // 0待审核, 1已认证, 2已拒绝, 3已禁用
    "verifiedAt": "2026-01-10T10:00:00Z",
    "rejectReason": null
  }
}
```

---

### 4.2 订单管理模块

#### 4.2.1 获取订单列表
```
GET /api/v1/provider/orders?status=1&date=2026-01-11&page=1&pageSize=10

Response:
{
  "code": 0,
  "data": {
    "list": [
      {
        "id": 10001,
        "orderNo": "ES202601110001",
        "service": {
          "name": "陪诊服务",
          "category": "escort"
        },
        "user": {
          "id": 123,
          "nickname": "王大爷",
          "phone": "138****8000",
          "avatar": "https://..."
        },
        "serviceTime": "2026-01-12T09:00:00Z",
        "serviceLocation": "市人民医院",
        "serviceDetail": {...},
        "specialRequirements": "需要帮忙记录医嘱",
        "contactName": "王大爷",
        "contactPhone": "13800138000",
        "finalPrice": 70.00,
        "earnAmount": 63.00,  // 扣除平台服务费后的收入
        "status": 1,  // 1待接单
        "createdAt": "2026-01-11T10:00:00Z"
      }
    ],
    "total": 15,
    "page": 1,
    "pageSize": 10
  }
}
```

#### 4.2.2 接单
```
POST /api/v1/provider/orders/:id/accept

Response:
{
  "code": 0,
  "message": "接单成功",
  "data": {
    "status": 2,  // 2待服务
    "userPhone": "13800138000",  // 接单后显示完整手机号
    "serviceTime": "2026-01-12T09:00:00Z"
  }
}
```

#### 4.2.3 拒单
```
POST /api/v1/provider/orders/:id/reject

Request:
{
  "reason": "时间冲突，无法服务"
}

Response:
{
  "code": 0,
  "message": "已拒单"
}
```

#### 4.2.4 开始服务
```
POST /api/v1/provider/orders/:id/start

Request:
{
  "location": {
    "longitude": 116.407526,
    "latitude": 39.904030
  }
}

Response:
{
  "code": 0,
  "message": "服务已开始",
  "data": {
    "status": 3,  // 3服务中
    "startedAt": "2026-01-12T09:00:00Z"
  }
}
```

#### 4.2.5 完成服务
```
POST /api/v1/provider/orders/:id/finish

Request:
{
  "actualDuration": 180,  // 实际服务时长（分钟）
  "serviceNote": "已陪同完成挂号、就诊、取药",
  "images": ["https://..."]  // 服务照片（可选）
}

Response:
{
  "code": 0,
  "message": "服务已完成，等待用户确认",
  "data": {
    "status": 4,  // 4已完成
    "finishedAt": "2026-01-12T12:00:00Z",
    "earnAmount": 63.00
  }
}
```

---

### 4.3 服务发布模块（商户功能）

#### 4.3.1 发布服务（新功能）
```
POST /api/v1/provider/services

Request:
{
  "name": "专业陪诊服务（三甲医院）",
  "category": "escort",
  "description": "10年从业经验，熟悉北京各大三甲医院流程...",
  "coverImage": "https://...",
  "images": ["https://...", "https://..."],
  "price": 100.00,
  "unit": "次",
  "serviceTime": "2-3小时",
  "serviceCities": ["北京市"],
  "serviceDistricts": ["朝阳区", "海淀区"],
  "highlights": [
    "10年从业经验",
    "熟悉医院流程",
    "耐心细致"
  ],
  "includeItems": [
    "挂号取号",
    "陪同就诊",
    "协助检查",
    "取药拿报告"
  ],
  "excludeItems": [
    "不包含医疗费用",
    "不包含交通费"
  ]
}

Response:
{
  "code": 0,
  "message": "发布成功，等待审核",
  "data": {
    "id": 2001,
    "status": 0  // 0待审核, 1已上架, 2已拒绝, 3已下架
  }
}
```

#### 4.3.2 获取我的服务列表
```
GET /api/v1/provider/services?status=1&page=1&pageSize=10

Response:
{
  "code": 0,
  "data": {
    "list": [
      {
        "id": 2001,
        "name": "专业陪诊服务（三甲医院）",
        "category": "escort",
        "coverImage": "https://...",
        "price": 100.00,
        "unit": "次",
        "status": 1,
        "stats": {
          "viewCount": 156,
          "orderCount": 23,
          "rating": 5.0
        },
        "createdAt": "2026-01-10T10:00:00Z"
      }
    ]
  }
}
```

#### 4.3.3 更新服务
```
PUT /api/v1/provider/services/:id

Request:
{
  "price": 120.00,
  "description": "更新后的描述..."
}

Response:
{
  "code": 0,
  "message": "更新成功"
}
```

#### 4.3.4 上下架服务
```
PUT /api/v1/provider/services/:id/status

Request:
{
  "status": 3  // 1上架, 3下架
}

Response:
{
  "code": 0,
  "message": "操作成功"
}
```

---

### 4.4 收益管理模块

#### 4.4.1 获取收益概况
```
GET /api/v1/provider/earnings/overview

Response:
{
  "code": 0,
  "data": {
    "totalEarnings": 15800.00,  // 总收入
    "availableBalance": 3200.00,  // 可提现余额
    "withdrawingAmount": 500.00,  // 提现中
    "frozenAmount": 200.00,  // 冻结金额（订单纠纷）
    "thisMonthEarnings": 2100.00,  // 本月收入
    "thisMonthOrders": 28,  // 本月订单数
    "rating": 4.9,  // 评分
    "serviceCount": 156  // 服务次数
  }
}
```

#### 4.4.2 获取收益明细
```
GET /api/v1/provider/earnings/records?type=income&startDate=2026-01-01&endDate=2026-01-11&page=1&pageSize=20

Response:
{
  "code": 0,
  "data": {
    "list": [
      {
        "id": 5001,
        "type": "income",  // income收入, withdraw提现, refund退款
        "orderNo": "ES202601110001",
        "amount": 63.00,
        "platformFee": 7.00,  // 平台服务费（10%）
        "actualAmount": 63.00,
        "description": "陪诊服务",
        "status": "completed",
        "createdAt": "2026-01-12T12:00:00Z"
      }
    ]
  }
}
```

#### 4.4.3 申请提现
```
POST /api/v1/provider/withdraw

Request:
{
  "amount": 500.00,
  "withdrawMethod": "alipay",  // alipay, wechat, bank
  "accountInfo": {
    "alipayAccount": "wang@example.com",
    "realName": "王师傅"
  }
}

Response:
{
  "code": 0,
  "message": "提现申请已提交，预计3个工作日到账",
  "data": {
    "withdrawId": 6001,
    "amount": 500.00,
    "fee": 2.00,  // 提现手续费
    "actualAmount": 498.00,
    "status": "processing"
  }
}
```

#### 4.4.4 获取提现记录
```
GET /api/v1/provider/withdraw/records?page=1&pageSize=10

Response:
{
  "code": 0,
  "data": {
    "list": [
      {
        "id": 6001,
        "amount": 500.00,
        "fee": 2.00,
        "actualAmount": 498.00,
        "withdrawMethod": "alipay",
        "status": "success",  // processing, success, failed
        "createdAt": "2026-01-10T10:00:00Z",
        "completedAt": "2026-01-13T15:30:00Z"
      }
    ]
  }
}
```

---

### 4.5 数据统计模块

#### 4.5.1 获取业绩统计
```
GET /api/v1/provider/statistics?period=month&date=2026-01

Response:
{
  "code": 0,
  "data": {
    "period": "2026-01",
    "summary": {
      "orderCount": 28,
      "completedCount": 25,
      "cancelCount": 2,
      "completeRate": 89.3,
      "totalEarnings": 2100.00,
      "avgRating": 4.9
    },
    "dailyData": [
      {
        "date": "2026-01-01",
        "orderCount": 2,
        "earnings": 126.00
      },
      {
        "date": "2026-01-02",
        "orderCount": 1,
        "earnings": 63.00
      }
      // ...
    ],
    "categoryData": [
      {
        "category": "escort",
        "categoryName": "陪诊服务",
        "orderCount": 20,
        "earnings": 1500.00
      },
      {
        "category": "transport",
        "categoryName": "出行陪同",
        "orderCount": 8,
        "earnings": 600.00
      }
    ]
  }
}
```

---

## 5. 家人端接口

### 5.1 家人关系模块

#### 5.1.1 关联老人（扫码或输入邀请码）
```
POST /api/v1/family/bind

Request:
{
  "elderPhone": "13800138000",
  "verifyCode": "123456",  // 老人端生成的验证码
  "relation": "儿子",
  "isEmergency": true
}

Response:
{
  "code": 0,
  "message": "关联成功",
  "data": {
    "elder": {
      "id": 123,
      "nickname": "王大爷",
      "avatar": "https://...",
      "age": 78
    },
    "permissions": {
      "canViewHealth": true,
      "canViewLocation": true,
      "canViewStory": true,
      "canManageService": false
    }
  }
}
```

#### 5.1.2 获取关联的老人列表
```
GET /api/v1/family/elders

Response:
{
  "code": 0,
  "data": [
    {
      "id": 123,
      "nickname": "爸爸",
      "avatar": "https://...",
      "age": 78,
      "relation": "儿子",
      "isEmergency": true,
      "lastActiveAt": "2026-01-11T15:30:00Z",
      "healthStatus": "normal",  // normal, attention, abnormal
      "unreadStoryCount": 2
    }
  ]
}
```

---

### 5.2 健康查看模块

#### 5.2.1 查看老人健康数据
```
GET /api/v1/family/elder/:elderId/health/records?recordType=blood_pressure&days=7

Response:
{
  "code": 0,
  "data": {
    // 与C端相同的数据结构
    "records": [...],
    "trend": {...},
    "alerts": [
      {
        "type": "high_blood_pressure",
        "level": "warning",
        "message": "今天血压偏高，建议关注",
        "time": "2026-01-11T08:30:00Z"
      }
    ]
  }
}
```

#### 5.2.2 获取健康报告
```
GET /api/v1/family/elder/:elderId/health/report?month=2026-01

Response:
{
  "code": 0,
  "data": {
    "elderName": "王大爷",
    "period": "2026-01",
    "summary": {
      "recordDays": 28,  // 记录天数
      "recordCount": 84,  // 记录次数
      "medicineAdherence": 95.2,  // 用药依从率（%）
      "abnormalDays": 2  // 异常天数
    },
    "bloodPressure": {
      "avgValue": "119/76",
      "trend": "stable",
      "abnormalCount": 2
    },
    "bloodSugar": {...},
    "medicines": [
      {
        "name": "降压药",
        "adherence": 96.7,
        "missedCount": 3
      }
    ],
    "suggestions": [
      "血压控制良好，继续保持",
      "注意监测血糖变化"
    ]
  }
}
```

---

### 5.3 故事查看模块

#### 5.3.1 查看老人故事
```
GET /api/v1/family/elder/:elderId/stories?page=1&pageSize=10

Response:
{
  "code": 0,
  "data": {
    // 与C端相同的数据结构
  }
}
```

#### 5.3.2 评论故事
```
POST /api/v1/family/elder/:elderId/stories/:storyId/comments

Request:
{
  "content": "爸爸今天看起来很开心呀！"
}

Response:
{
  "code": 0,
  "message": "评论成功"
}
```

---

### 5.4 关怀提醒模块

#### 5.4.1 获取关怀提醒
```
GET /api/v1/family/elder/:elderId/care-reminders

Response:
{
  "code": 0,
  "data": [
    {
      "type": "inactive",
      "title": "爸爸已3天未活跃",
      "message": "爸爸最近使用APP较少，建议您给他打个电话",
      "priority": "medium",
      "time": "2026-01-11T10:00:00Z"
    },
    {
      "type": "abnormal_health",
      "title": "今天血压偏高",
      "message": "爸爸今天的血压是135/85，偏高，建议关注",
      "priority": "high",
      "time": "2026-01-11T08:30:00Z"
    },
    {
      "type": "missed_medicine",
      "title": "忘记吃药了",
      "message": "爸爸今天12:00的降压药未服用",
      "priority": "high",
      "time": "2026-01-11T12:30:00Z"
    }
  ]
}
```

#### 5.4.2 一键呼叫老人
```
POST /api/v1/family/elder/:elderId/call

Response:
{
  "code": 0,
  "message": "呼叫请求已发送",
  "data": {
    "phone": "13800138000"
  }
}
```

---

## 6. 通用接口

### 6.1 文件上传
```
POST /api/v1/upload

Request (multipart/form-data):
{
  "file": <File>,
  "type": "image"  // image, audio, video, document
}

Response:
{
  "code": 0,
  "data": {
    "url": "https://oss.example.com/upload/abc123.jpg",
    "filename": "photo.jpg",
    "size": 2048000,
    "mimeType": "image/jpeg"
  }
}
```

### 6.2 获取城市列表
```
GET /api/v1/common/cities

Response:
{
  "code": 0,
  "data": [
    {
      "province": "北京市",
      "cities": ["北京市"]
    },
    {
      "province": "广东省",
      "cities": ["广州市", "深圳市", "珠海市"]
    }
  ]
}
```

### 6.3 获取字典数据
```
GET /api/v1/common/dict?type=service_category

Response:
{
  "code": 0,
  "data": [
    {
      "value": "escort",
      "label": "陪诊服务",
      "icon": "https://..."
    },
    {
      "value": "meal",
      "label": "约饭送餐",
      "icon": "https://..."
    }
  ]
}
```

---

## 7. WebSocket实时接口

### 7.1 连接WebSocket
```
ws://api.elderlycare.com/ws?token={token}

客户端连接后，服务器返回：
{
  "type": "connected",
  "data": {
    "userId": 123,
    "sessionId": "ws_session_abc123"
  }
}
```

### 7.2 消息类型

#### 7.2.1 用药提醒
```json
{
  "type": "medicine_reminder",
  "data": {
    "medicineId": 456,
    "medicineName": "降压药",
    "dosage": "1片",
    "time": "12:00"
  },
  "timestamp": 1705123456789
}
```

#### 7.2.2 新订单通知（服务人员）
```json
{
  "type": "new_order",
  "data": {
    "orderId": 10001,
    "orderNo": "ES202601110001",
    "serviceName": "陪诊服务",
    "serviceTime": "2026-01-12T09:00:00Z",
    "price": 70.00
  }
}
```

#### 7.2.3 订单状态变更
```json
{
  "type": "order_status_changed",
  "data": {
    "orderId": 10001,
    "oldStatus": 1,
    "newStatus": 2,
    "message": "服务人员已接单"
  }
}
```

#### 7.2.4 家人关怀通知
```json
{
  "type": "family_care",
  "data": {
    "familyId": 234,
    "familyName": "小明",
    "message": "您的儿子给您打来电话",
    "action": "answer_call"
  }
}
```

#### 7.2.5 AI主动关怀
```json
{
  "type": "ai_proactive_care",
  "data": {
    "message": "王大爷，该吃降压药啦～",
    "action": "open_medicine"
  }
}
```

### 7.3 心跳保持
```
客户端每30秒发送：
{
  "type": "ping"
}

服务器返回：
{
  "type": "pong"
}
```

---

## 8. 错误码定义

### 8.1 通用错误码（1000-1999）
```
1000: 系统错误
1001: 参数错误
1002: Token失效
1003: 权限不足
1004: 请求过于频繁
1005: 服务暂不可用
```

### 8.2 用户模块（2000-2999）
```
2001: 用户不存在
2002: 密码错误
2003: 验证码错误
2004: 验证码已过期
2005: 手机号已注册
2006: 账号已被禁用
2007: 实名认证失败
```

### 8.3 订单模块（3000-3999）
```
3001: 订单不存在
3002: 订单状态错误
3003: 支付失败
3004: 订单已取消
3005: 订单不可取消（服务已开始）
3006: 退款失败
```

### 8.4 服务模块（4000-4999）
```
4001: 服务人员不可用
4002: 时间段已被预约
4003: 超出服务范围
4004: 服务人员认证未通过
4005: 服务已下架
```

### 8.5 资源模块（5000-5999）
```
5001: 资源不存在
5002: 资源已删除
5003: 无权访问该资源
5004: 文件上传失败
5005: 文件格式不支持
5006: 文件大小超出限制
```

---

## 9. API开发规范

### 9.1 命名规范
```
1. 使用RESTful风格
   - GET /api/v1/users/:id        获取用户
   - POST /api/v1/users           创建用户
   - PUT /api/v1/users/:id        更新用户
   - DELETE /api/v1/users/:id     删除用户

2. 使用小写字母和连字符
   - ✅ /api/v1/health-records
   - ❌ /api/v1/healthRecords
   - ❌ /api/v1/HealthRecords

3. 复数形式表示集合
   - ✅ /api/v1/orders
   - ❌ /api/v1/order

4. 动作使用动词
   - ✅ POST /api/v1/orders/:id/pay
   - ❌ POST /api/v1/orders/:id/payment
```

### 9.2 版本控制
```
URL路径版本：/api/v1/...
请求头版本：Accept: application/vnd.elderlycare.v1+json

版本升级策略：
- v1 → v2：保留v1至少6个月
- 提前3个月通知客户端升级
- 使用废弃标记（Deprecated）
```

### 9.3 安全规范
```
1. HTTPS强制
2. JWT Token认证
3. API限流（每分钟100次）
4. 敏感信息脱敏（手机号、身份证）
5. SQL注入防护
6. XSS防护
7. CSRF防护
```

### 9.4 性能规范
```
1. 响应时间：
   - P95 < 200ms
   - P99 < 500ms

2. 分页限制：
   - 默认20条
   - 最大100条

3. 缓存策略：
   - 热点数据Redis缓存
   - CDN静态资源加速
   - HTTP缓存头设置

4. 数据库优化：
   - 必要字段添加索引
   - 避免N+1查询
   - 使用连接池
```

---

## 10. 接口文档生成

### 使用Swagger/OpenAPI
```typescript
// NestJS中使用装饰器自动生成文档

@ApiTags('用户模块')
@Controller('api/v1/users')
export class UsersController {
  
  @Get(':id')
  @ApiOperation({ summary: '获取用户信息' })
  @ApiParam({ name: 'id', description: '用户ID' })
  @ApiResponse({ status: 200, description: '成功', type: UserDto })
  @ApiResponse({ status: 404, description: '用户不存在' })
  async getUser(@Param('id') id: number) {
    // ...
  }
}
```

访问文档：https://api.elderlycare.com/api-docs

---

## 11. 总结

### API架构特点

```
✅ RESTful风格，清晰易懂
✅ 三端分离，权限明确
✅ 统一响应格式，易于处理
✅ WebSocket实时通讯
✅ 完善的错误码体系
✅ 安全、性能、规范并重
```

### 核心接口数量统计

```
C端（老人端）：约60个接口
├── 用户模块：5个
├── 健康管理：10个
├── 人生故事：8个
├── 社交圈子：12个
├── 生活服务：15个
└── AI陪伴：10个

B端（商户端）：约30个接口
├── 认证模块：5个
├── 订单管理：10个
├── 服务发布：8个
├── 收益管理：5个
└── 数据统计：2个

家人端：约15个接口
├── 家人关系：3个
├── 健康查看：5个
├── 故事查看：3个
└── 关怀提醒：4个

通用接口：约10个

总计：约115个接口
```

---

**API设计完成！** ✅

