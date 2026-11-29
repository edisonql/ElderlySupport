<template>
  <view class="chat-page">
    <!-- 消息列表 -->
    <scroll-view
      class="message-list"
      scroll-y
      :scroll-into-view="scrollIntoView"
      scroll-with-animation
    >
      <view
        v-for="msg in messages"
        :id="`msg-${msg.id}`"
        :key="msg.id"
        class="message-row"
        :class="{ mine: msg.senderId === myId }"
      >
        <image
          v-if="msg.senderId !== myId"
          class="msg-avatar"
          :src="friendAvatar"
          mode="aspectFill"
        ></image>
        <view class="message-bubble">
          <image
            v-if="msg.messageType === 1"
            class="bubble-image"
            :src="msg.content"
            mode="aspectFill"
            @click="previewImage(msg.content)"
          ></image>
          <view v-else-if="msg.messageType === 2" class="voice-bubble" @click="playVoice(msg)">
            <text class="voice-icon">🎙️</text>
            <text class="voice-text">{{ voiceDurationText(msg) }}</text>
          </view>
          <text v-else class="bubble-text">{{ msg.content }}</text>
        </view>
        <image
          v-if="msg.senderId === myId"
          class="msg-avatar"
          :src="myAvatar"
          mode="aspectFill"
        ></image>
      </view>

      <view v-if="messages.length === 0" class="empty-chat">
        <text class="empty-text">和好友打个招呼吧~</text>
      </view>
    </scroll-view>

    <!-- 输入栏 -->
    <view class="input-bar">
      <input
        class="message-input"
        v-model="inputText"
        placeholder="输入消息..."
        confirm-type="send"
        @confirm="sendText"
      />
      <view class="send-btn" :class="{ disabled: !inputText }" @click="sendText">
        发送
      </view>
    </view>
  </view>
</template>

<script>
import api from '@/common/api.js';
import { formatRelativeTime } from '@/common/utils.js';

export default {
  data() {
    return {
      friendId: '',
      friendName: '',
      friendAvatar: '',
      myId: '',
      myAvatar: '',
      messages: [],
      page: 1,
      pageSize: 30,
      total: 0,
      hasMore: true,
      loading: false,
      inputText: '',
      scrollIntoView: '',
      pollTimer: null,
    };
  },

  onLoad(options) {
    this.friendId = options.friendId || '';
    const userInfo = uni.getStorageSync('userInfo') || {};
    this.myId = userInfo.id ? String(userInfo.id) : '';
    this.friendName = options.friendName || '';
    this.friendAvatar = options.friendAvatar || '';
    if (this.friendName) {
      uni.setNavigationBarTitle({ title: this.friendName });
    }
    if (this.friendId) {
      this.loadMessages();
    }
  },

  onShow() {
    if (this.friendId) {
      this.loadMessages();
    }
    this.startPolling();
  },

  onHide() {
    this.stopPolling();
  },

  onUnload() {
    this.stopPolling();
  },

  methods: {
    async loadMessages() {
      if (this.loading) return;
      this.loading = true;
      try {
        const res = await api.social.friends.messages(this.friendId, {
          page: this.page,
          pageSize: this.pageSize,
        });
        const data = res.data || {};
        const list = data.list || [];
        if (this.page === 1) {
          this.messages = list;
        } else {
          this.messages = [...list, ...this.messages];
        }
        this.total = data.total || 0;
        this.hasMore = this.messages.length < this.total;
        // 首次加载滚动到底部
        if (this.page === 1 && this.messages.length > 0) {
          this.$nextTick(() => {
            this.scrollIntoView = `msg-${this.messages[this.messages.length - 1].id}`;
          });
        }
      } catch (err) {
        console.error('加载消息失败:', err);
      } finally {
        this.loading = false;
      }
    },

    async sendText() {
      const content = (this.inputText || '').trim();
      if (!content) return;
      try {
        const msg = await api.social.friends.send(this.friendId, {
          content,
          messageType: 0,
        });
        this.inputText = '';
        this.messages.push(msg.data || msg);
        this.$nextTick(() => {
          this.scrollIntoView = `msg-${msg.data.id}`;
        });
      } catch (err) {
        console.error('发送失败:', err);
      }
    },

    previewImage(url) {
      uni.previewImage({ urls: [url] });
    },

    playVoice(msg) {
      uni.showToast({ title: '语音播放', icon: 'none' });
    },

    voiceDurationText() {
      return '语音';
    },

    startPolling() {
      this.stopPolling();
      // 每 5 秒刷新未读，有新消息时追加
      this.pollTimer = setInterval(() => {
        if (this.friendId) {
          this.loadNewMessages();
        }
      }, 5000);
    },

    stopPolling() {
      if (this.pollTimer) {
        clearInterval(this.pollTimer);
        this.pollTimer = null;
      }
    },

    async loadNewMessages() {
      try {
        const res = await api.social.friends.messages(this.friendId, {
          page: 1,
          pageSize: this.pageSize,
        });
        const list = (res.data?.list) || [];
        // 去重后合并新消息
        const existing = new Set(this.messages.map((m) => m.id));
        const fresh = list.filter((m) => !existing.has(m.id));
        if (fresh.length > 0) {
          this.messages = [...this.messages, ...fresh];
          this.$nextTick(() => {
            this.scrollIntoView = `msg-${fresh[fresh.length - 1].id}`;
          });
        }
      } catch (err) {
        console.error('刷新消息失败:', err);
      }
    },
  },
};
</script>

<style lang="scss" scoped>
.chat-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #F7F8FA;
}

.message-list {
  flex: 1;
  padding: 24rpx 32rpx;
  overflow: hidden;
  box-sizing: border-box;
  width: 100%;
}

.message-row {
  display: flex;
  align-items: flex-start;
  margin-bottom: 24rpx;

  &.mine {
    flex-direction: row-reverse;
  }

  .msg-avatar {
    width: 72rpx;
    height: 72rpx;
    border-radius: 50%;
    background: #F0F0F0;
    flex-shrink: 0;
  }

  .message-bubble {
    max-width: 60%;
    margin: 0 16rpx;
    padding: 20rpx 24rpx;
    background: #FFFFFF;
    border-radius: 16rpx;
    box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);

    .bubble-text {
      font-size: 30rpx;
      color: #333333;
      line-height: 1.5;
      word-break: break-all;
    }

    .bubble-image {
      width: 240rpx;
      height: 240rpx;
      border-radius: 8rpx;
    }

    .voice-bubble {
      display: flex;
      align-items: center;
      gap: 8rpx;

      .voice-icon {
        font-size: 36rpx;
      }

      .voice-text {
        font-size: 28rpx;
        color: #333333;
      }
    }
  }
}

.mine .message-bubble {
  background: #2D5A4A;

  .bubble-text {
    color: #FFFFFF;
  }

  .voice-bubble .voice-text {
    color: #FFFFFF;
  }
}

.empty-chat {
  display: flex;
  justify-content: center;
  padding: 120rpx 0;

  .empty-text {
    font-size: 28rpx;
    color: #999999;
  }
}

.input-bar {
  display: flex;
  align-items: center;
  padding: 16rpx 24rpx;
  background: #FFFFFF;
  border-top: 1rpx solid #F2F3F5;
  padding-bottom: calc(16rpx + env(safe-area-inset-bottom));

  .message-input {
    flex: 1;
    height: 76rpx;
    padding: 0 24rpx;
    background: #F5F5F5;
    border-radius: 38rpx;
    font-size: 30rpx;
    color: #333333;
  }

  .send-btn {
    margin-left: 20rpx;
    padding: 18rpx 36rpx;
    font-size: 30rpx;
    color: #FFFFFF;
    background: #2D5A4A;
    border-radius: 38rpx;

    &.disabled {
      opacity: 0.5;
    }
  }
}
</style>
