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
            <text class="voice-icon">{{ playingId === msg.id ? '🔊' : '🎙️' }}</text>
            <text class="voice-text">{{ playingId === msg.id ? '播放中...' : voiceDurationText(msg) }}</text>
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
      <view class="voice-btn touchable" @click="openVoiceInput">
        <text class="voice-btn-icon">🎤</text>
      </view>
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

    <!-- 语音输入弹窗 -->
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
  </view>
</template>

<script>
import api from '@/common/api.js';
import { showError, showSuccess } from '@/common/utils.js';
import VoiceInput from '@/components/voice-input.vue';

export default {
  components: {
    VoiceInput,
  },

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
      showVoiceInput: false,
      pendingVoice: null, // 已录制的语音 { url, duration }
      playingId: null,
      audioContext: null,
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
    if (this.audioContext) {
      this.audioContext.destroy();
      this.audioContext = null;
    }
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
        const payload = msg.data || msg;
        this.inputText = '';
        this.messages.push(payload);
        this.$nextTick(() => {
          this.scrollIntoView = `msg-${payload.id}`;
        });
      } catch (err) {
        console.error('发送失败:', err);
      }
    },

    previewImage(url) {
      uni.previewImage({ urls: [url] });
    },

    // 语音录制完成：立即发出语音条，弹窗保持打开以便继续转文字
    async handleVoiceRecord(data) {
      if (!data || !data.url) return;
      this.pendingVoice = { url: data.url, duration: data.duration };
      await this.sendVoice(data.url);
    },

    // 语音转文字完成：把识别结果填入输入框，由用户确认后发送
    handleVoiceConvert(data) {
      const text = (data.text || '').trim();
      if (!text) {
        showError('没有识别到内容，请重试');
        return;
      }
      this.showVoiceInput = false;
      this.inputText = text;
      this.pendingVoice = null;
      showSuccess('已识别为文字，可直接发送');
    },

    openVoiceInput() {
      this.showVoiceInput = true;
    },

    async sendVoice(url) {
      if (!url) return;
      try {
        const msg = await api.social.friends.send(this.friendId, {
          content: url,
          messageType: 2,
        });
        const payload = msg.data || msg;
        this.messages.push(payload);
        this.pendingVoice = null;
        this.$nextTick(() => {
          this.scrollIntoView = `msg-${payload.id}`;
        });
      } catch (err) {
        console.error('发送语音失败:', err);
      }
    },

    playVoice(msg) {
      if (!msg.content) return;
      if (!this.audioContext) {
        this.audioContext = uni.createInnerAudioContext();
        this.audioContext.onEnded(() => {
          this.playingId = null;
        });
        this.audioContext.onError(() => {
          this.playingId = null;
          showError('播放失败');
        });
      }
      if (this.playingId === msg.id) {
        this.audioContext.stop();
        this.playingId = null;
        return;
      }
      this.audioContext.src = msg.content;
      this.audioContext.play();
      this.playingId = msg.id;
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

  .voice-btn {
    width: 76rpx;
    height: 76rpx;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #F5F5F5;
    border-radius: 50%;
    margin-right: 16rpx;

    .voice-btn-icon {
      font-size: 36rpx;
    }
  }

  .message-input {
    flex: 1;
    min-width: 0;
    height: 76rpx;
    padding: 0 24rpx;
    background: #F5F5F5;
    border-radius: 38rpx;
    font-size: 30rpx;
    color: #333333;
  }

  .send-btn {
    flex-shrink: 0;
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

/* 语音输入弹窗 */
.voice-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 999;
  display: flex;
  align-items: flex-end;

  .voice-modal-content {
    width: 100%;
    background: #FFFFFF;
    border-radius: 40rpx 40rpx 0 0;
    padding: 32rpx;
    padding-bottom: calc(32rpx + env(safe-area-inset-bottom));
    box-sizing: border-box;

    .voice-modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 24rpx;

      .voice-modal-title {
        font-size: 34rpx;
        font-weight: 600;
        color: #333333;
      }

      .voice-modal-close {
        font-size: 36rpx;
        color: #999999;
        padding: 0 12rpx;
      }
    }
  }
}

.touchable {
  &:active {
    opacity: 0.7;
  }
}
</style>
