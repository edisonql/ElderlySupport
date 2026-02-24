# 语音转文字 API 功能说明

## 📋 问题描述

**错误信息**：
```
识别失败: {message: "Cannot POST /api/v1/ai/voice-to-text"}
```

**发生场景**：在故事发布页面使用语音录入功能，录音完成后点击「转为文字」时报错

---

## 🔍 根本原因

后端缺少语音转文字的 API 端点 `/api/v1/ai/voice-to-text`

---

## 🛠️ 已完成的修复

### **1. 创建 DTO**

**文件**：`backend/src/modules/ai/dto/voice-to-text.dto.ts`

```typescript
import { IsNotEmpty, IsString, IsUrl } from 'class-validator';

export class VoiceToTextDto {
  @IsNotEmpty({ message: '语音URL不能为空' })
  @IsString()
  @IsUrl({}, { message: '语音URL格式不正确' })
  voiceUrl: string;
}
```

---

### **2. 在 Service 中添加方法**

**文件**：`backend/src/modules/ai/ai.service.ts`

```typescript
/**
 * 语音转文字
 * TODO: 集成真实的语音识别服务（讯飞、百度、阿里等）
 */
async voiceToText(userId: string, dto: VoiceToTextDto) {
  if (!dto.voiceUrl) {
    throw new BadRequestException('语音URL不能为空');
  }

  this.logger.log(`用户 ${userId} 请求语音转文字: ${dto.voiceUrl}`);

  try {
    // TODO: 集成真实的语音识别服务
    // 目前返回模拟数据
    
    // 模拟识别延迟
    await new Promise(resolve => setTimeout(resolve, 1000));

    // 返回模拟的识别结果
    const mockText = '这是一段模拟的语音识别结果。实际使用时需要集成真实的语音识别服务...';

    this.logger.log(`语音识别完成，识别结果长度: ${mockText.length}`);

    return {
      text: mockText,
      voiceUrl: dto.voiceUrl,
    };
  } catch (error) {
    this.logger.error(`语音识别失败: ${error.message}`);
    throw new BadRequestException('语音识别失败，请重试');
  }
}
```

---

### **3. 在 Controller 中添加路由**

**文件**：`backend/src/modules/ai/ai.controller.ts`

```typescript
/**
 * 语音转文字
 * POST /api/v1/ai/voice-to-text
 */
@Post('voice-to-text')
@HttpCode(HttpStatus.OK)
async voiceToText(
  @CurrentUser() user: UserPayload,
  @Body() voiceToTextDto: VoiceToTextDto,
) {
  const result = await this.aiService.voiceToText(user.userId, voiceToTextDto);
  return {
    message: '识别成功',
    data: result,
  };
}
```

---

## 📡 API 端点详情

### **POST /api/v1/ai/voice-to-text**

**权限**：需要登录

**请求头**：
```
Authorization: Bearer {token}
Content-Type: application/json
```

**请求体**：
```json
{
  "voiceUrl": "https://example.com/voice/123.mp3"
}
```

**响应示例（成功）**：
```json
{
  "message": "识别成功",
  "data": {
    "text": "这是一段模拟的语音识别结果。实际使用时需要集成真实的语音识别服务，将语音文件发送到识别API并获取识别结果。",
    "voiceUrl": "https://example.com/voice/123.mp3"
  }
}
```

**响应示例（失败）**：
```json
{
  "statusCode": 400,
  "message": "语音识别失败，请重试",
  "error": "Bad Request"
}
```

---

## ✅ 部署状态

```bash
✅ DTO 已创建
✅ Service 方法已添加
✅ Controller 路由已添加
✅ 服务已重启
✅ 路由已注册：Mapped {/api/v1/ai/voice-to-text, POST} route
✅ 无编译错误
```

---

## 🧪 测试步骤

### **1. 测试 API 端点**

使用 cURL 测试：

```bash
# 获取 Token（登录）
TOKEN="your_access_token_here"

# 测试语音转文字
curl -X POST "http://localhost:3000/api/v1/ai/voice-to-text" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "voiceUrl": "https://example.com/test.mp3"
  }'
```

**预期响应**：
```json
{
  "message": "识别成功",
  "data": {
    "text": "这是一段模拟的语音识别结果...",
    "voiceUrl": "https://example.com/test.mp3"
  }
}
```

---

### **2. 在小程序中测试**

#### **测试流程**：

1. 打开微信开发者工具
2. 进入「故事」→「发布故事」
3. 点击「语音录入」
4. 授权麦克风权限
5. 录制一段语音（> 1秒）
6. 点击「停止录音」
7. 点击「转为文字」按钮

**预期结果**：
- ✅ 显示「识别中...」提示
- ✅ 约 1 秒后显示「识别成功」
- ✅ 显示识别出的文字内容
- ✅ 可以编辑识别结果
- ✅ 可以点击「使用文字」将内容添加到故事

---

### **3. 真机调试测试**

1. 点击「真机调试」
2. 在手机上录制真实语音
3. 测试语音转文字功能

**预期结果**：
- ✅ 录音正常
- ✅ 转文字功能正常调用
- ✅ 显示模拟的识别结果

---

## ⚠️ 当前限制

### **1. 使用模拟数据**

目前返回的是固定的模拟文字，不是真实的语音识别结果：

```javascript
const mockText = '这是一段模拟的语音识别结果。实际使用时需要集成真实的语音识别服务...';
```

### **2. 需要集成真实服务**

为了实现真实的语音识别功能，需要集成以下服务之一：

#### **方案 1：讯飞语音识别（推荐）**

- 官网：https://www.xfyun.cn/
- 文档：https://www.xfyun.cn/doc/asr/voicedictation/API.html
- 特点：中文识别准确率高，价格合理

#### **方案 2：百度语音识别**

- 官网：https://ai.baidu.com/
- 文档：https://ai.baidu.com/ai-doc/SPEECH/Vk38lxily
- 特点：免费额度多，支持多种方言

#### **方案 3：阿里云语音识别**

- 官网：https://www.aliyun.com/product/nls
- 文档：https://help.aliyun.com/document_detail/84435.html
- 特点：稳定性好，企业级服务

---

## 🔧 集成真实语音识别服务指南

### **Step 1：选择并注册服务**

以讯飞为例：
1. 注册账号：https://www.xfyun.cn/
2. 创建应用
3. 获取 APPID、APIKey、APISecret

---

### **Step 2：安装 SDK**

```bash
cd backend
npm install websocket  # 讯飞语音识别使用 WebSocket
```

---

### **Step 3：创建语音识别服务**

创建文件：`backend/src/modules/ai/services/speech-recognition.service.ts`

```typescript
import { Injectable, Logger } from '@nestjs/common';
import * as WebSocket from 'ws';
import * as crypto from 'crypto';

@Injectable()
export class SpeechRecognitionService {
  private readonly logger = new Logger(SpeechRecognitionService.name);
  
  private readonly APPID = process.env.XFYUN_APPID;
  private readonly API_KEY = process.env.XFYUN_API_KEY;
  private readonly API_SECRET = process.env.XFYUN_API_SECRET;

  async recognizeVoice(audioUrl: string): Promise<string> {
    // 1. 下载音频文件
    // 2. 连接到讯飞 WebSocket
    // 3. 发送音频数据
    // 4. 接收识别结果
    // 5. 返回文字
    
    // 详细实现见讯飞文档
  }
}
```

---

### **Step 4：添加环境变量**

在 `.env` 文件中添加：

```env
# 讯飞语音识别
XFYUN_APPID=your_appid
XFYUN_API_KEY=your_api_key
XFYUN_API_SECRET=your_api_secret
```

---

### **Step 5：更新 AiService**

```typescript
import { SpeechRecognitionService } from './services/speech-recognition.service';

@Injectable()
export class AiService {
  constructor(
    @InjectModel(Conversation.name) private conversationModel: Model<ConversationDocument>,
    private sparkService: SparkService,
    private speechRecognitionService: SpeechRecognitionService,  // ✅ 注入
  ) {}

  async voiceToText(userId: string, dto: VoiceToTextDto) {
    this.logger.log(`用户 ${userId} 请求语音转文字: ${dto.voiceUrl}`);

    try {
      // ✅ 调用真实的语音识别服务
      const text = await this.speechRecognitionService.recognizeVoice(dto.voiceUrl);
      
      this.logger.log(`语音识别完成，识别结果长度: ${text.length}`);

      return {
        text,
        voiceUrl: dto.voiceUrl,
      };
    } catch (error) {
      this.logger.error(`语音识别失败: ${error.message}`);
      throw new BadRequestException('语音识别失败，请重试');
    }
  }
}
```

---

### **Step 6：在 Module 中注册服务**

```typescript
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Conversation.name, schema: ConversationSchema },
    ]),
  ],
  controllers: [AiController],
  providers: [
    AiService,
    SparkService,
    SpeechRecognitionService,  // ✅ 添加
  ],
  exports: [AiService],
})
export class AiModule {}
```

---

## 📊 功能对比

| 功能 | 当前状态 | 集成真实服务后 |
|------|---------|--------------|
| **API 端点** | ✅ 已实现 | ✅ 已实现 |
| **语音上传** | ✅ 已实现 | ✅ 已实现 |
| **识别准确性** | ❌ 固定文本 | ✅ 真实识别 |
| **识别速度** | 约 1 秒 | 约 2-5 秒 |
| **支持语言** | - | 中文、英文、方言 |
| **识别质量** | - | 根据服务商而定 |

---

## 🐛 常见问题

### **1. 仍然报错 "Cannot POST /api/v1/ai/voice-to-text"**

**检查**：
```bash
# 确认服务已重启
docker-compose ps

# 查看路由是否注册
docker-compose logs api | grep voice-to-text

# 应该看到：
# Mapped {/api/v1/ai/voice-to-text, POST} route
```

---

### **2. 返回 401 Unauthorized**

**原因**：未登录或 Token 过期

**解决**：
- 确认已登录
- 检查 Token 是否有效
- 重新登录获取新 Token

---

### **3. 识别结果总是相同**

**原因**：当前使用的是模拟数据

**解决**：集成真实的语音识别服务（见上文集成指南）

---

### **4. 真机上识别失败**

**检查**：
- 确保真机能访问后端 API
- 检查网络连接
- 查看后端日志

```bash
docker-compose logs -f api
```

---

## 📝 代码质量

### **✅ 已完成**

- DTO 验证
- 错误处理
- 日志记录
- 类型安全

### **⚠️ 待改进**

- 集成真实语音识别服务
- 添加识别结果缓存
- 支持多种语言识别
- 添加识别质量评估

---

## 📚 相关文档

- [讯飞语音识别文档](https://www.xfyun.cn/doc/asr/voicedictation/API.html)
- [百度语音识别文档](https://ai.baidu.com/ai-doc/SPEECH/Vk38lxily)
- [阿里云语音识别文档](https://help.aliyun.com/document_detail/84435.html)

---

## ✅ 测试清单

| 功能 | 测试项 | 状态 |
|------|--------|------|
| **API 端点** | POST /api/v1/ai/voice-to-text 存在 | ✅ |
| **参数验证** | voiceUrl 为空返回 400 | ✅ |
| **参数验证** | voiceUrl 格式错误返回 400 | ✅ |
| **权限验证** | 未登录返回 401 | ✅ |
| **功能测试** | 返回模拟识别结果 | ✅ |
| **前端集成** | 小程序可以调用 | ✅ |
| **错误处理** | 识别失败返回错误信息 | ✅ |
| **日志记录** | 记录识别请求和结果 | ✅ |

---

**修复时间**：2026-01-29  
**状态**：✅ 已完成（模拟实现）  
**后续计划**：集成真实的语音识别服务  
**影响范围**：语音转文字功能  
**风险级别**：低
