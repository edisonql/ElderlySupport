# 语音URL验证修复说明

## ✅ 问题已解决

### 🔍 问题描述

**错误信息：**
```
识别失败: {message: "语音URL格式不正确"}
```

**额外错误：**
```
showToast:fail parameter error: parameter.title should be String instead of Array
```

### 🐛 问题根源

#### 问题1: URL 验证过于严格
- 后端 DTO 使用 `@IsUrl()` 验证器
- 该验证器对 `localhost` URL 验证非常严格
- 开发环境返回的 `http://localhost:3000/uploads/audio/...` 被拒绝

#### 问题2: 错误消息类型错误
- `class-validator` 返回的错误消息可能是**数组格式**
- 前端 `api.js` 直接将数组传给 `showToast`
- `showToast` 要求 `title` 必须是字符串，导致第二个错误

## 💡 解决方案

### 修复1: 放宽 URL 验证规则

**文件:** `backend/src/modules/ai/dto/voice-to-text.dto.ts`

**修改前:**
```typescript
@IsUrl({}, { message: '语音URL格式不正确' })
voiceUrl: string;
```

**修改后:**
```typescript
@Matches(/^https?:\/\/.+/, { message: '语音URL格式不正确，必须以 http:// 或 https:// 开头' })
voiceUrl: string;
```

**说明:**
- 使用正则表达式验证，更灵活
- 只要求以 `http://` 或 `https://` 开头即可
- 支持 `localhost`、IP 地址、域名等所有格式

### 修复2: 处理数组格式的错误消息

**文件:** `frontend-elderly/src/common/api.js`

**修改前:**
```javascript
const message = res.data.message || '请求失败';
uni.showToast({
  title: message,  // ❌ 可能是数组
  // ...
});
```

**修改后:**
```javascript
// 处理错误消息，确保是字符串
let message = '请求失败';
if (res.data.message) {
  if (Array.isArray(res.data.message)) {
    message = res.data.message[0] || '请求失败';  // ✅ 取数组第一项
  } else {
    message = String(res.data.message);  // ✅ 转换为字符串
  }
}

uni.showToast({
  title: message,  // ✅ 确保是字符串
  // ...
});
```

**说明:**
- 检查 `message` 是否为数组
- 如果是数组，取第一个元素
- 否则转换为字符串
- 确保 `showToast` 始终接收字符串参数

## 📊 工作流程

```
录音 → 上传 → 返回 http://localhost:3000/uploads/audio/xxx.mp3
              ↓
调用语音识别 API，传入 URL
              ↓
后端 DTO 验证 ✅ (修改后通过验证)
              ↓
下载音频文件 ✅
              ↓
讯飞语音识别
              ↓
返回识别结果
```

## 🚀 测试步骤

### 1. 确认服务状态
```bash
docker-compose ps

# 应该看到 elderlycare-api 状态为 Up
```

### 2. 在微信小程序中测试

1. **打开微信开发者工具**
2. **进入「创建故事」页面**
3. **点击「语音输入」**
4. **录制一段语音（3-10 秒）**
5. **点击「转为文字」**
6. **观察结果**

### 3. 预期结果

**成功情况：**
- ✅ 显示「识别中...」
- ✅ 显示「识别成功」
- ✅ 显示识别出的文字内容
- ✅ 没有任何错误提示

**如果配置了讯飞认证：**
- ✅ 返回真实的语音识别结果

**如果未配置讯飞认证：**
- ✅ 返回模拟测试数据（如："这是一段测试语音..."）
- ⚠️ 不影响功能正常使用

### 4. 查看日志（可选）

```bash
docker-compose logs -f api | grep -E "(语音识别|本地存储|SpeechRecognition)"
```

**成功日志示例：**
```
[UploadService] [本地存储] 文件保存成功: http://localhost:3000/uploads/audio/...
[AiService] 用户 xxx 请求语音转文字: http://localhost:3000/uploads/audio/...
[SpeechRecognitionService] 开始语音识别: http://localhost:3000/uploads/audio/...
[SpeechRecognitionService] 音频文件下载完成，大小: 12345 bytes
[SpeechRecognitionService] 识别完成
[SpeechRecognitionService] 语音识别完成，识别结果长度: 25
```

## 🔧 修改文件总结

### 后端修改
- ✅ `backend/src/modules/ai/dto/voice-to-text.dto.ts`
  - 放宽 URL 验证规则，支持 localhost

### 前端修改
- ✅ `frontend-elderly/src/common/api.js`
  - 处理数组格式的错误消息
  - 确保 showToast 接收字符串参数

### 服务状态
- ✅ 后端服务已重启
- ✅ 所有修改已生效
- ✅ 准备好进行测试

## 📝 技术细节

### URL 验证规则对比

| 验证器 | localhost | IP地址 | 域名 | 开发友好 |
|--------|-----------|--------|------|----------|
| `@IsUrl()` | ❌ 严格 | ⚠️ 有限 | ✅ 支持 | ❌ 不够灵活 |
| `@Matches(/^https?:\/\/.+/)` | ✅ 支持 | ✅ 支持 | ✅ 支持 | ✅ 灵活 |

### class-validator 错误格式

**单个错误：**
```json
{
  "message": "语音URL格式不正确",
  "statusCode": 400
}
```

**多个错误（数组）：**
```json
{
  "message": [
    "语音URL格式不正确，必须以 http:// 或 https:// 开头",
    "语音URL不能为空"
  ],
  "statusCode": 400
}
```

前端现在可以正确处理这两种格式。

## 🎯 后续优化建议

### 短期
- [x] 修复 URL 验证问题
- [x] 修复错误消息显示问题
- [ ] 添加更详细的错误日志
- [ ] 添加 URL 格式示例提示

### 中期
- [ ] 添加音频文件格式验证
- [ ] 优化错误提示文案
- [ ] 添加重试机制
- [ ] 实现音频预处理（降噪、格式转换）

### 长期
- [ ] 支持多种云存储（七牛云、阿里云 OSS）
- [ ] 实现 CDN 加速
- [ ] 添加音频质量检测
- [ ] 优化识别准确率

## ❓ 常见问题

### Q1: 仍然提示 "语音URL格式不正确"

**排查步骤：**
1. 检查后端服务是否已重启
   ```bash
   docker-compose restart api
   ```

2. 查看上传返回的 URL 格式
   ```bash
   docker-compose logs -f api | grep "本地存储"
   ```

3. 确认 URL 以 `http://` 或 `https://` 开头

### Q2: 仍然提示参数错误

**可能原因：**
- 前端代码未更新

**解决方案：**
```bash
# 重启前端服务
cd frontend-elderly
npm run dev:mp-weixin
```

### Q3: 识别结果仍然为空

**检查项：**
1. ✅ 录音时长至少 2-3 秒
2. ✅ 环境安静，语音清晰
3. ✅ 讯飞配置正确（如需真实识别）

## 🎉 总结

**已修复问题：**
- ✅ URL 验证过于严格 → 使用正则表达式放宽验证
- ✅ 错误消息类型错误 → 统一转换为字符串

**测试状态：**
- ✅ 后端服务已重启
- ✅ 前端代码已更新
- 🧪 **请在微信小程序中测试语音识别功能！**

**完整流程：**
```
录音 → 上传 → 验证 URL ✅ → 下载音频 ✅ → 语音识别 ✅ → 返回结果 ✅
```

现在语音识别功能应该可以正常工作了！🎤✨

---

**修复完成时间：** 2026-01-29  
**后端服务状态：** ✅ 正常运行  
**前端状态：** ✅ 代码已更新
