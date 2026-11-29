<template>
  <view class="chat-page">
    <!-- 顶栏 -->
    <view class="chat-header">
      <view class="header-btn touchable" @click="toggleHistory">
        <text class="header-btn-icon">📜</text>
      </view>
      <view class="header-title">
        <text class="header-title-text">{{ conversationTitle || 'AI小伴' }}</text>
      </view>
      <view class="header-right">
        <view v-if="conversationId" class="header-btn touchable" @click="confirmEndConversation">
          <text class="header-btn-icon">⏹️</text>
        </view>
        <view class="header-btn touchable" @click="startNewConversation">
          <text class="header-btn-icon">➕</text>
        </view>
      </view>
    </view>

    <!-- 对话历史抽屉 -->
    <view v-if="showHistory" class="history-overlay" @click="showHistory = false">
      <view class="history-drawer" @click.stop>
        <view class="history-header">
          <text class="history-title">对话记录</text>
          <text class="history-close touchable" @click="showHistory = false">✕</text>
        </view>
        <scroll-view class="history-list" scroll-y>
          <view
            v-for="conv in conversations"
            :key="conv.conversationId"
            class="history-item touchable"
            :class="{ active: conv.conversationId === conversationId }"
            @click="switchConversation(conv.conversationId)"
          >
            <view class="history-item-main">
              <text class="history-item-preview">{{ conv.lastMessage || '空对话' }}</text>
              <text class="history-item-time">{{ formatConvTime(conv.updatedAt) }}</text>
            </view>
            <view
              class="history-item-status"
              :class="{ ended: conv.status !== 1 }"
            >{{ conv.status === 1 ? '进行中' : '已结束' }}</view>
          </view>
          <view v-if="conversations.length === 0" class="history-empty">
            <text class="history-empty-text">暂无对话记录</text>
          </view>
        </scroll-view>
      </view>
    </view>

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

    <!-- 语音录入弹窗 -->
    <view v-if="showVoiceInput" class="voice-modal-overlay" @click="showVoiceInput = false">
      <view class="voice-modal-content" @click.stop>
        <view class="voice-modal-header">
          <text class="voice-modal-title">语音输入</text>
          <text class="voice-modal-close" @click="showVoiceInput = false">✕</text>
        </view>
        <voice-input
          @record="handleVoiceRecord"
          @convert="handleVoiceConvert"
        />
      </view>
    </view>

    <!-- 输入区域 -->
    <view class="input-area safe-bottom">
      <view class="input-container">
        <view class="voice-btn touchable" @click="openVoiceInput">
          <text class="voice-btn-icon">🎤</text>
        </view>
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
import VoiceInput from '@/components/voice-input.vue';

export default {
  components: {
    VoiceInput,
  },

  data() {
    return {
      messages: [],
      inputText: '',
      isLoading: false,
      conversationId: '',
      scrollTop: 0,
      showVoiceInput: false,
      showHistory: false,
      conversations: [],
      historyLoading: false,
      conversationTitle: '',
    };
  },

  onLoad() {
    this.loadHistory();
    this.loadConversations();
  },

  methods: {
    async loadConversations() {
      this.historyLoading = true;
      try {
        const result = await api.ai.conversations({ page: 1, limit: 50 });
        this.conversations = result.data.list || [];
      } catch (error) {
        console.error('加载对话列表失败:', error);
      } finally {
        this.historyLoading = false;
      }
    },

    async loadHistory() {
      try {
        const result = await api.ai.conversations({ page: 1, limit: 1 });
        if (result.data.list.length > 0) {
          const conversation = result.data.list[0];
          if (conversation.status === 1) {
            this.conversationId = conversation.conversationId;
            this.conversationTitle = conversation.lastMessage
              ? conversation.lastMessage.slice(0, 20) + (conversation.lastMessage.length > 20 ? '...' : '')
              : 'AI小伴';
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

    toggleHistory() {
      this.showHistory = !this.showHistory;
      if (this.showHistory && this.conversations.length === 0) {
        this.loadConversations();
      }
    },

    async switchConversation(convId) {
      this.showHistory = false;
      if (convId === this.conversationId) return;
      this.isLoading = true;
      try {
        const detail = await api.ai.conversationDetail(convId);
        this.conversationId = convId;
        this.messages = detail.data.messages.map(msg => ({
          ...msg,
          timestamp: new Date(msg.timestamp),
        }));
        this.conversationTitle = detail.data.messages[detail.data.messages.length - 1]?.content?.slice(0, 20) || 'AI小伴';
        this.scrollToBottom();
      } catch (error) {
        console.error('切换对话失败:', error);
        showError('切换对话失败');
      } finally {
        this.isLoading = false;
      }
    },

    startNewConversation() {
      this.conversationId = '';
      this.messages = [];
      this.inputText = '';
      this.conversationTitle = '';
      this.scrollToBottom();
    },

    confirmEndConversation() {
      uni.showModal({
        title: '结束对话',
        content: '确定要结束当前对话吗？结束后将无法继续发送消息。',
        confirmColor: '#2D5A4A',
        success: async (res) => {
          if (res.confirm) {
            await this.endConversation();
          }
        },
      });
    },

    async endConversation() {
      if (!this.conversationId) return;
      try {
        await api.ai.endConversation(this.conversationId);
        uni.showToast({ title: '对话已结束', icon: 'success' });
        this.conversationId = '';
        this.messages = [];
        this.conversationTitle = '';
        this.loadConversations();
      } catch (error) {
        console.error('结束对话失败:', error);
        showError('结束对话失败');
      }
    },

    sendQuickMessage(text) {
      this.inputText = text;
      this.sendMessage();
    },

    // 语音录制完成
    handleVoiceRecord(data) {
      // 录音已上传，文字转换由用户在弹窗内手动触发
    },

    // 语音转文字完成，填入输入框
    handleVoiceConvert(data) {
      this.inputText = this.inputText
        ? this.inputText + data.text
        : data.text;
      this.showVoiceInput = false;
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
          this.conversationTitle = text.slice(0, 20) + (text.length > 20 ? '...' : '');
          this.loadConversations();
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

    formatConvTime(date) {
      if (!date) return '';
      const d = new Date(date);
      const now = new Date();
      const isToday = d.toDateString() === now.toDateString();
      if (isToday) {
        return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      }
      const yesterday = new Date(now);
      yesterday.setDate(yesterday.getDate() - 1);
      if (d.toDateString() === yesterday.toDateString()) {
        return '昨天';
      }
      return `${d.getMonth() + 1}/${d.getDate()}`;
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

// 顶栏
.chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24rpx 32rpx;
  background: $bg-card;
  border-bottom: 2rpx solid $bg-soft;
  box-shadow: 0 4rpx 20rpx rgba(45, 90, 74, 0.04);

  .header-title {
    flex: 1;
    text-align: center;
    overflow: hidden;

    .header-title-text {
      font-size: 36rpx;
      font-weight: 700;
      color: $text-primary;
    }
  }

  .header-right {
    display: flex;
    align-items: center;
    gap: 8rpx;
  }

  .header-btn {
    width: 72rpx;
    height: 72rpx;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: $bg-warm;

    .header-btn-icon {
      font-size: 36rpx;
    }
  }
}

// 对话历史抽屉
.history-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 1000;

  .history-drawer {
    position: absolute;
    top: 0;
    left: 0;
    bottom: 0;
    width: 560rpx;
    background: $bg-page;
    display: flex;
    flex-direction: column;
    box-shadow: 8rpx 0 32rpx rgba(0, 0, 0, 0.12);

    .history-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 40rpx 32rpx 24rpx;
      background: $bg-card;
      border-bottom: 2rpx solid $bg-soft;

      .history-title {
        font-size: 36rpx;
        font-weight: 700;
        color: $text-primary;
      }

      .history-close {
        font-size: 40rpx;
        color: $text-muted;
      }
    }

    .history-list {
      flex: 1;
      padding: 20rpx;

      .history-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        background: $bg-card;
        border-radius: 20rpx;
        padding: 24rpx;
        margin-bottom: 16rpx;
        border: 2rpx solid $bg-soft;

        &.active {
          border-color: $primary;
          background: rgba(45, 90, 74, 0.06);
        }

        .history-item-main {
          flex: 1;
          overflow: hidden;
          margin-right: 16rpx;

          .history-item-preview {
            display: block;
            font-size: 30rpx;
            color: $text-primary;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            margin-bottom: 8rpx;
          }

          .history-item-time {
            display: block;
            font-size: 24rpx;
            color: $text-muted;
          }
        }

        .history-item-status {
          flex-shrink: 0;
          font-size: 22rpx;
          color: $primary;
          padding: 6rpx 16rpx;
          background: rgba(45, 90, 74, 0.12);
          border-radius: 20rpx;

          &.ended {
            color: $text-muted;
            background: $bg-soft;
          }
        }
      }

      .history-empty {
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 120rpx 0;

        .history-empty-text {
          font-size: 30rpx;
          color: $text-muted;
        }
      }
    }
  }
}

.message-list {
  flex: 1;
  padding: 32rpx;
  padding-bottom: 200rpx;
  box-sizing: border-box;
  width: 100%;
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
