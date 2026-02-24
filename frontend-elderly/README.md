# 长者伴 - C端（老人端）

> uni-app + Vue 3 + uView UI 打造的适老化移动应用

## 开发环境

- Node.js >= 20.x
- HBuilderX 或 微信开发者工具

## 安装依赖

```bash
npm install
```

## 开发

### H5开发（浏览器）

```bash
npm run dev:h5

# 访问 http://localhost:8080
```

### 微信小程序

```bash
npm run dev:mp-weixin

# 在微信开发者工具中打开 dist/dev/mp-weixin 目录
```

### App开发

```bash
# iOS（需要Mac）
npm run dev:app-ios

# Android
npm run dev:app-android
```

## 构建

```bash
# H5
npm run build:h5

# 微信小程序
npm run build:mp-weixin

# App
npm run build:app
```

## 目录结构

```
frontend-elderly/
├── pages/              # 页面
│   ├── index/         # 首页
│   ├── story/         # 故事
│   ├── social/        # 圈子
│   ├── health/        # 健康
│   └── user/          # 我的
├── components/        # 组件
├── store/            # 状态管理（Pinia）
├── api/              # API接口
├── utils/            # 工具函数
├── static/           # 静态资源
├── App.vue           # 应用入口
├── main.js           # JS入口
├── manifest.json     # 应用配置
└── pages.json        # 页面配置
```

## API配置

修改 `manifest.json` 中的代理配置：

```json
{
  "h5": {
    "devServer": {
      "proxy": {
        "/api": {
          "target": "http://localhost:3000",
          "changeOrigin": true
        }
      }
    }
  }
}
```

## 适老化设计规范

### 字体大小
- 标题：40-48rpx
- 正文：32-36rpx
- 辅助文字：28rpx

### 颜色对比度
- 文字：#333333（深灰）
- 背景：#FFFFFF / #F5F5F5
- 主色：#2D7FF9（蓝色）

### 交互
- 最小点击区域：88rpx × 88rpx
- 按钮高度：100rpx
- 圆角：12-16rpx

### 组件使用

```vue
<!-- 大号按钮 -->
<u-button 
  type="primary" 
  size="large"
  :custom-style="{height: '100rpx', fontSize: '36rpx'}"
>
  立即登录
</u-button>

<!-- 大号卡片 -->
<view class="elder-card">
  <text class="elder-text">内容</text>
</view>
```

## 注意事项

1. 所有文字必须大号清晰
2. 按钮必须足够大，方便点击
3. 减少复杂操作，简化流程
4. 提供语音交互入口
5. 重要操作需二次确认

