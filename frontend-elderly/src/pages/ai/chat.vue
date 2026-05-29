<template>
  <view class="chat-page">
    <!-- 聊天消息列表 -->
    <scroll-view
      class="message-list"
      scroll-y
      :scroll-top="scrollTop"
      scroll-with-animation
    >
      <!-- 欢迎消息 -->
      <view v-if="messages.length === 0" class="welcome-section">
        <view class="ai-avatar-large">
          <text class="avatar-emoji">🤖</text>
        </view>
        <text class="welcome-title">您好，我是AI小伴</text>
        <text class="welcome-subtitle">有什么可以帮助您的吗？</text>
        
        <view class="quick-questions">
          <view class="quick-item touchable" @click="sendQuickMessage('今天天气怎么样？')">
            <text class="quick-icon">🌤️</text>
            <text class="quick-text">今天天气怎么样？</text>
          </view>
          <view class="quick-item touchable" @click="sendQuickMessage('给我讲个故事吧')">
            <text class="quick-icon">📖</text>
            <text class="quick-text">给我讲个故事吧</text>
          </view>
          <view class="quick-item touchable" @click="sendQuickMessage('陪我聊聊天')">
            <text class="quick-icon">💬</text>
            <text class="quick-text">陪我聊聊天</text>
          </view>
          <view class="quick-item touchable" @click="sendQuickMessage('提醒我吃药')">
            <text class="quick-icon">💊</text>
            <text class="quick-text">提醒我吃药</text>
          </view>
        </view>
      </view>

      <!-- 消息列表 -->
      <view
        v-for="(msg, index) in messages"
        :key="index"
        class="message-item"
        :class="msg.role === 'user' ? 'user-message' : 'ai-message'"
      >
        <view class="avatar-wrapper">
          <view class="avatar" :class="msg.role === 'user' ? 'user-avatar' : 'ai-avatar'">
            <text class="avatar-text">{{ msg.role === 'user' ? '我' : 'AI' }}</text>
          </view>
        </view>
        <view class="message-bubble">
          <text class="message-text">{{ msg.content }}</text>
          <text class="message-time">{{ formatTime(msg.timestamp) }}</text>
        </view>
      </view>

      <!-- 加载状态 -->
      <view v-if="isLoading" class="message-item ai-message">
        <view class="avatar-wrapper">
          <view class="avatar ai-avatar">
            <text class="avatar-text">AI</text>
          </view>
        </view>
        <view class="message-bubble loading-bubble">
          <view class="typing-indicator">
            <view class="dot"></view>
            <view class="dot"></view>
            <view class="dot"></view>
          </view>
          <text class="loading-text">正在思考中...</text>
        </view>
      </view>
    </scroll-view>

    <!-- 输入区域 -->
    <view class="input-area safe-bottom">
      <view class="input-container">
        <input
          class="message-input"
          v-model="inputText"
          placeholder="说点什么吧..."
          placeholder-class="input-placeholder"
          confirm-type="send"
          @confirm="sendMessage"
          :disabled="isLoading"
        />
        <button
          class="send-btn touchable"
          :class="{ active: inputText && !isLoading }"
          @click="sendMessage"
          :disabled="!inputText || isLoading"
        >
          <text class="send-icon">➤</text>
        </button>
      </view>
    </view>
  </view>
</template>

<script>
import api from '@/common/api.js';
import { formatRelativeTime, showError } from '@/common/utils.js';

export default {
  data() {
    return {
      messages: [],
      inputText: '',
      isLoading: false,
      conversationId: '',
      scrollTop: 0,
    };
  },

  onLoad() {
    this.loadHistory();
  },

  methods: {
    async loadHistory() {
      try {
        const result = await api.ai.conversations({ page: 1, limit: 1 });
        if (result.data.list.length > 0) {
          const conversation = result.data.list[0];
          if (conversation.status === 1) {
            this.conversationId = conversation.conversationId;
            const detail = await api.ai.conversationDetail(this.conversationId);
            this.messages = detail.data.messages.map(msg => ({
              ...msg,
              timestamp: new Date(msg.timestamp),
            }));
            this.scrollToBottom();
          }
        }
      } catch (error) {
        console.error('加载历史失败:', error);
      }
    },

    sendQuickMessage(text) {
      this.inputText = text;
      this.sendMessage();
    },

    async sendMessage() {
      if (!this.inputText.trim()) return;

      const userMessage = {
        role: 'user',
        content: this.inputText,
        timestamp: new Date(),
      };

      this.messages.push(userMessage);
      const text = this.inputText;
      this.inputText = '';
      this.isLoading = true;

      this.scrollToBottom();

      try {
        const result = await api.ai.chat({
          message: text,
          conversationId: this.conversationId || undefined,
        });

        if (!this.conversationId) {
          this.conversationId = result.data.conversationId;
        }

        const aiMessage = {
          role: 'assistant',
          content: result.data.message,
          timestamp: new Date(),
        };

        this.messages.push(aiMessage);
        this.scrollToBottom();
      } catch (error) {
        console.error('发送消息失败:', error);
        // 移除刚才添加的发送失败的用户消息
        this.messages.pop();
        
        if (error.message.includes('陪伴时间到了') || error.message.includes('已用完')) {
          uni.showModal({
            title: '温馨提示',
            content: '爷爷/奶奶，今天我的免费陪伴时间到了，让孩子帮您开通长期陪伴吧~',
            confirmText: '去开通',
            cancelText: '再等等',
            confirmColor: '#2D5A4A',
            success: (res) => {
              if (res.confirm) {
                // 跳转到服务列表或购买页面
                uni.navigateTo({
                  url: '/pages/service/list'
                });
              }
            }
          });
        } else {
          showError('发送失败，请重试');
        }
      } finally {
        this.isLoading = false;
      }
    },

    formatTime(time) {
      return formatRelativeTime(time);
    },

    scrollToBottom() {
      this.$nextTick(() => {
        this.scrollTop = 9999999;
      });
    },
  },
};
</script>

<style lang="scss" scoped>
// 主题变量
$primary: #2D5A4A;
$primary-light: #3D7A64;
$accent: #E07B39;

$text-primary: #1A1A1A;
$text-secondary: #4A4A4A;
$text-muted: #6B6B6B;

$bg-page: #FBF8F4;
$bg-card: #FFFFFF;
$bg-warm: #F5EDE4;
$bg-soft: #F0E8DE;

.chat-page {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: $bg-page;
}

.message-list {
  flex: 1;
  padding: 32rpx;
  padding-bottom: 200rpx;
}

// 欢迎区域
.welcome-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 80rpx 20rpx;

  .ai-avatar-large {
    width: 160rpx;
    height: 160rpx;
    background: linear-gradient(135deg, $primary 0%, $primary-light 100%);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 32rpx;
    box-shadow: 0 12rpx 36rpx rgba(45, 90, 74, 0.2);

    .avatar-emoji {
      font-size: 72rpx;
    }
  }

  .welcome-title {
    font-size: 44rpx;
    font-weight: 700;
    color: $text-primary;
    margin-bottom: 12rpx;
  }

  .welcome-subtitle {
    font-size: 32rpx;
    color: $text-muted;
    margin-bottom: 48rpx;
  }

  .quick-questions {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 20rpx;

    .quick-item {
      display: flex;
      align-items: center;
      background: $bg-card;
      padding: 28rpx 32rpx;
      border-radius: 20rpx;
      box-shadow: 0 6rpx 20rpx rgba(45, 90, 74, 0.06);
      border: 2rpx solid $bg-soft;

      .quick-icon {
        font-size: 40rpx;
        margin-right: 20rpx;
      }

      .quick-text {
        font-size: 34rpx;
        color: $text-primary;
        font-weight: 500;
      }
    }
  }
}

// 消息样式
.message-item {
  display: flex;
  margin-bottom: 32rpx;
  align-items: flex-start;

  .avatar-wrapper {
    flex-shrink: 0;
  }

  .avatar {
    width: 80rpx;
    height: 80rpx;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;

    .avatar-text {
      font-size: 28rpx;
      font-weight: 700;
      color: #FFFFFF;
    }
  }

  .user-avatar {
    background: linear-gradient(135deg, $accent 0%, #F5A66B 100%);
  }

  .ai-avatar {
    background: linear-gradient(135deg, $primary 0%, $primary-light 100%);
  }

  .message-bubble {
    max-width: 520rpx;
    padding: 28rpx 32rpx;
    border-radius: 24rpx;
    position: relative;

    .message-text {
      font-size: 34rpx;
      line-height: 1.7;
      word-break: break-all;
    }

    .message-time {
      display: block;
      font-size: 24rpx;
      margin-top: 12rpx;
      opacity: 0.6;
    }
  }

  &.user-message {
    flex-direction: row-reverse;

    .avatar-wrapper {
      margin-left: 20rpx;
    }

    .message-bubble {
      background: linear-gradient(135deg, $primary 0%, $primary-light 100%);
      color: #FFFFFF;
      border-bottom-right-radius: 8rpx;
      box-shadow: 0 6rpx 20rpx rgba(45, 90, 74, 0.15);
    }
  }

  &.ai-message {
    .avatar-wrapper {
      margin-right: 20rpx;
    }

    .message-bubble {
      background: $bg-card;
      color: $text-primary;
      border-bottom-left-radius: 8rpx;
      box-shadow: 0 6rpx 20rpx rgba(45, 90, 74, 0.06);
      border: 2rpx solid $bg-soft;
    }
  }
}

// 加载动画
.loading-bubble {
  display: flex;
  align-items: center;
  gap: 16rpx;

  .typing-indicator {
    display: flex;
    gap: 8rpx;

    .dot {
      width: 16rpx;
      height: 16rpx;
      background: $primary;
      border-radius: 50%;
      animation: bounce 1.4s infinite ease-in-out both;

      &:nth-child(1) { animation-delay: -0.32s; }
      &:nth-child(2) { animation-delay: -0.16s; }
    }
  }

  .loading-text {
    font-size: 30rpx;
    color: $text-muted;
  }
}

@keyframes bounce {
  0%, 80%, 100% {
    transform: scale(0.6);
    opacity: 0.5;
  }
  40% {
    transform: scale(1);
    opacity: 1;
  }
}

// 输入区域
.input-area {
  background: $bg-card;
  padding: 24rpx 32rpx;
  border-top: 2rpx solid $bg-soft;
  box-shadow: 0 -4rpx 20rpx rgba(45, 90, 74, 0.04);

  .input-container {
    display: flex;
    align-items: center;
    gap: 20rpx;

    .message-input {
      flex: 1;
      height: 88rpx;
      padding: 0 32rpx;
      font-size: 34rpx;
      background: $bg-warm;
      border-radius: 44rpx;
      border: 2rpx solid transparent;
      transition: all 0.3s ease;

      &:focus {
        background: #FFFFFF;
        border-color: $primary;
      }
    }

    .input-placeholder {
      color: #AAAAAA;
      font-size: 32rpx;
    }

    .send-btn {
      width: 88rpx;
      height: 88rpx;
      padding: 0;
      background: $bg-soft;
      border-radius: 50%;
      border: none;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.3s ease;

      .send-icon {
        font-size: 36rpx;
        color: $text-muted;
        transform: rotate(-45deg);
      }

      &.active {
        background: linear-gradient(135deg, $primary 0%, $primary-light 100%);
        box-shadow: 0 8rpx 24rpx rgba(45, 90, 74, 0.2);

        .send-icon {
          color: #FFFFFF;
        }
      }
    }
  }
}

// 安全区域
.safe-bottom {
  padding-bottom: constant(safe-area-inset-bottom);
  padding-bottom: env(safe-area-inset-bottom);
}

// 触控反馈
.touchable {
  transition: transform 0.15s ease, opacity 0.15s ease;
  
  &:active {
    transform: scale(0.97);
    opacity: 0.9;
  }
}
</style>
