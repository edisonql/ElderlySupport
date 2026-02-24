<template>
  <view class="chat-page">
    <!-- 聊天消息列表 -->
    <scroll-view
      class="message-list"
      scroll-y
      :scroll-top="scrollTop"
      scroll-with-animation
    >
      <view
        v-for="(msg, index) in messages"
        :key="index"
        class="message-item"
        :class="msg.role === 'user' ? 'user-message' : 'ai-message'"
      >
        <view class="avatar">
          <image
            :src="msg.role === 'user' ? userAvatar : aiAvatar"
            mode="aspectFill"
          ></image>
        </view>
        <view class="message-content">
          <text class="message-text">{{ msg.content }}</text>
          <text class="message-time">{{ formatTime(msg.timestamp) }}</text>
        </view>
      </view>

      <view v-if="isLoading" class="loading-message">
        <text class="loading-text">AI正在思考中...</text>
      </view>
    </scroll-view>

    <!-- 输入框 -->
    <view class="input-bar">
      <input
        class="message-input"
        v-model="inputText"
        placeholder="说点什么吧..."
        confirm-type="send"
        @confirm="sendMessage"
        :disabled="isLoading"
      />
      <button
        class="send-btn"
        @click="sendMessage"
        :disabled="!inputText || isLoading"
      >
        发送
      </button>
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
      userAvatar: '/static/avatar-user.png',
      aiAvatar: '/static/avatar-ai.png',
    };
  },

  onLoad() {
    this.loadHistory();
  },

  methods: {
    // 加载历史对话
    async loadHistory() {
      try {
        const result = await api.ai.conversations({ page: 1, limit: 1 });
        if (result.data.list.length > 0) {
          const conversation = result.data.list[0];
          if (conversation.status === 1) {
            // 如果有进行中的对话，加载详情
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

    // 发送消息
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
        showError('发送失败，请重试');
      } finally {
        this.isLoading = false;
      }
    },

    // 格式化时间
    formatTime(time) {
      return formatRelativeTime(time);
    },

    // 滚动到底部
    scrollToBottom() {
      this.$nextTick(() => {
        this.scrollTop = 9999999;
      });
    },

    // 结束对话
    async endConversation() {
      if (!this.conversationId) return;

      uni.showModal({
        title: '提示',
        content: '确定要结束当前对话吗？',
        success: async (res) => {
          if (res.confirm) {
            try {
              await api.ai.endConversation(this.conversationId);
              this.conversationId = '';
              this.messages = [];
            } catch (error) {
              console.error('结束对话失败:', error);
            }
          }
        },
      });
    },
  },
};
</script>

<style lang="scss" scoped>
.chat-page {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #F7F8FA;
}

.message-list {
  flex: 1;
  padding: 32rpx;
}

.message-item {
  display: flex;
  margin-bottom: 48rpx;

  &.user-message {
    flex-direction: row-reverse;

    .message-content {
      align-items: flex-end;
      background: #1989FA;
      color: #FFFFFF;
    }
  }

  &.ai-message {
    flex-direction: row;

    .message-content {
      align-items: flex-start;
      background: #FFFFFF;
      color: #333333;
    }
  }

  .avatar {
    width: 80rpx;
    height: 80rpx;
    flex-shrink: 0;
    margin: 0 24rpx;

    image {
      width: 100%;
      height: 100%;
      border-radius: 50%;
    }
  }

  .message-content {
    max-width: 500rpx;
    padding: 24rpx 32rpx;
    border-radius: 16rpx;
    display: flex;
    flex-direction: column;

    .message-text {
      font-size: 36rpx;
      line-height: 1.6;
      word-break: break-all;
    }

    .message-time {
      font-size: 24rpx;
      opacity: 0.6;
      margin-top: 16rpx;
    }
  }
}

.loading-message {
  text-align: center;
  padding: 32rpx;

  .loading-text {
    font-size: 32rpx;
    color: #999999;
  }
}

.input-bar {
  display: flex;
  align-items: center;
  padding: 24rpx 32rpx;
  background: #FFFFFF;
  border-top: 1rpx solid #EBEDF0;
  safe-area-inset-bottom: constant(safe-area-inset-bottom);
  safe-area-inset-bottom: env(safe-area-inset-bottom);

  .message-input {
    flex: 1;
    height: 80rpx;
    padding: 0 32rpx;
    font-size: 36rpx;
    background: #F7F8FA;
    border-radius: 40rpx;
    border: none;
  }

  .send-btn {
    width: 144rpx;
    height: 80rpx;
    line-height: 80rpx;
    margin-left: 24rpx;
    padding: 0;
    font-size: 36rpx;
    font-weight: 500;
    color: #FFFFFF;
    background: #1989FA;
    border-radius: 40rpx;
    border: none;

    &:disabled {
      opacity: 0.5;
    }
  }
}
</style>


