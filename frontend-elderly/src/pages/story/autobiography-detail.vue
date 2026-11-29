<template>
  <view class="autobiography-detail">
    <!-- 加载中 -->
    <view v-if="loading" class="loading-state">
      <text>加载中...</text>
    </view>

    <!-- 自传内容 -->
    <view v-else-if="autobiography" class="content">
      <!-- 封面 -->
      <view class="cover-section">
        <view class="cover-card">
          <text class="cover-icon">📖</text>
          <text class="cover-title">{{ autobiography.title }}</text>
          <view class="cover-meta">
            <text class="meta-item">{{ autobiography.chapterTitles.length }}个章节</text>
            <text class="meta-item">{{ autobiography.wordCount }}字</text>
          </view>
        </view>
      </view>

      <!-- 视频播放器 -->
      <view v-if="autobiography.videoUrl && autobiography.videoStatus === 2" class="video-section">
        <video
          class="video-player"
          :src="autobiography.videoUrl"
          controls
          show-fullscreen-btn
        ></video>
      </view>

      <!-- 视频生成状态 -->
      <view v-else-if="autobiography.videoStatus === 1" class="video-status generating">
        <text class="status-icon">⏳</text>
        <text class="status-text">朗读视频生成中，预计5-10分钟完成</text>
      </view>
      <view v-else-if="autobiography.videoStatus === 3" class="video-status failed">
        <text class="status-icon">⚠️</text>
        <text class="status-text">视频生成失败{{ autobiography.videoFailReason ? '：' + autobiography.videoFailReason : '' }}</text>
      </view>

      <!-- 章节导航 -->
      <view class="chapters-section">
        <view class="section-title">章节目录</view>
        <view class="chapter-list">
          <view
            v-for="(chapter, index) in autobiography.chapterTitles"
            :key="index"
            class="chapter-item"
            :class="{ active: currentChapter === index }"
            @click="scrollToChapter(index)"
          >
            <text class="chapter-num">{{ index + 1 }}</text>
            <text class="chapter-name">{{ chapter }}</text>
          </view>
        </view>
      </view>

      <!-- 正文内容 -->
      <view class="content-section">
        <view class="section-title">正文内容</view>
        <view class="content-text" id="contentArea">
          {{ autobiography.content }}
        </view>
      </view>

      <!-- 操作按钮 -->
      <view class="actions-section">
        <view
          class="action-btn"
          @click="generateVideo"
          v-if="autobiography.videoStatus !== 1 && autobiography.videoStatus !== 2"
        >
          <text class="action-icon">🎬</text>
          <text class="action-text">{{ autobiography.videoStatus === 3 ? '重新生成视频' : '生成朗读视频' }}</text>
        </view>
        <view class="action-btn share" @click="shareAutobiography">
          <text class="action-icon">📤</text>
          <text class="action-text">分享给家人</text>
        </view>
      </view>
    </view>

    <!-- 底部操作 -->
    <view class="bottom-bar">
      <button class="bottom-btn" @click="goBack">返回列表</button>
    </view>
  </view>
</template>

<script>
import api from '@/common/api.js';
import { showError, showSuccess, showLoading, hideLoading } from '@/common/utils.js';

export default {
  data() {
    return {
      autobiography: null,
      loading: true,
      currentChapter: 0,
      pollTimer: null,
    };
  },

  onLoad(options) {
    if (options.id) {
      this.loadDetail(options.id);
    } else {
      showError('参数错误');
      uni.navigateBack();
    }
  },

  onUnload() {
    this.stopPolling();
  },

  methods: {
    async loadDetail(id) {
      try {
        const result = await api.storyAi.getAutobiographyDetail(id);
        this.autobiography = result.data;
        // 视频生成中时轮询状态
        if (result.data.videoStatus === 1) {
          this.startPolling(id);
        } else {
          this.stopPolling();
        }
      } catch (error) {
        console.error('加载自传失败:', error);
        showError('加载失败');
        setTimeout(() => uni.navigateBack(), 1500);
      } finally {
        this.loading = false;
      }
    },

    startPolling(id) {
      this.stopPolling();
      this.pollTimer = setInterval(() => {
        api.storyAi.getAutobiographyDetail(id).then((result) => {
          this.autobiography = result.data;
          if (result.data.videoStatus !== 1) {
            this.stopPolling();
            if (result.data.videoStatus === 2) {
              showSuccess('视频生成完成！');
            }
          }
        }).catch(() => {});
      }, 15000);
    },

    stopPolling() {
      if (this.pollTimer) {
        clearInterval(this.pollTimer);
        this.pollTimer = null;
      }
    },

    async generateVideo() {
      try {
        showLoading('提交视频生成任务...');
        const result = await api.storyAi.generateVideo({
          autobiographyId: this.autobiography.id,
        });
        hideLoading();
        showSuccess('视频生成任务已提交');
        // 进入生成中状态并开始轮询
        this.autobiography.videoStatus = 1;
        this.startPolling(this.autobiography.id);
      } catch (error) {
        hideLoading();
        showError(error.message || '提交失败');
      }
    },

    shareAutobiography() {
      // TODO: 实现分享功能
      uni.share({
        provider: 'weixin',
        scene: 'WXSceneSession',
        type: 0,
        href: `https://your-domain.com/autobiography/${this.autobiography.id}`,
        title: this.autobiography.title,
        summary: `我整理了${this.autobiography.chapterTitles.length}个章节的人生故事`,
        imageUrl: 'https://your-cdn.com/share-icon.png',
        success: () => {
          showSuccess('分享成功');
        },
        fail: () => {
          showError('分享失败');
        },
      });
    },

    scrollToChapter(index) {
      this.currentChapter = index;
      // 滚动到对应章节（简化实现）
      uni.pageScrollTo({
        scrollTop: index * 500, // 粗略估算
        duration: 300,
      });
    },

    goBack() {
      uni.navigateBack();
    },
  },
};
</script>

<style lang="scss" scoped>
.autobiography-detail {
  min-height: 100vh;
  background: #F7F8FA;
  padding-bottom: 160rpx;
}

.loading-state {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 60vh;
  font-size: 36rpx;
  color: #999999;
}

.cover-section {
  padding: 32rpx;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);

  .cover-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 60rpx 40rpx;

    .cover-icon {
      font-size: 120rpx;
      margin-bottom: 32rpx;
    }

    .cover-title {
      font-size: 48rpx;
      font-weight: 600;
      color: #FFFFFF;
      text-align: center;
      line-height: 1.4;
      margin-bottom: 24rpx;
    }

    .cover-meta {
      display: flex;
      gap: 24rpx;

      .meta-item {
        font-size: 28rpx;
        color: rgba(255, 255, 255, 0.8);
        background: rgba(255, 255, 255, 0.2);
        padding: 12rpx 24rpx;
        border-radius: 20rpx;
      }
    }
  }
}

.video-section {
  padding: 32rpx;

  .video-player {
    width: 100%;
    height: 400rpx;
    border-radius: 16rpx;
  }
}

.video-status {
  margin: 0 32rpx 32rpx;
  padding: 32rpx;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  gap: 16rpx;

  .status-icon {
    font-size: 40rpx;
  }

  .status-text {
    font-size: 30rpx;
    flex: 1;
    line-height: 1.5;
  }

  &.generating {
    background: #FFF7E6;

    .status-text {
      color: #B45309;
    }
  }

  &.failed {
    background: #FEF2F2;

    .status-text {
      color: #DC2626;
    }
  }
}

.chapters-section {
  padding: 0 32rpx;
  margin-bottom: 32rpx;

  .section-title {
    font-size: 36rpx;
    font-weight: 600;
    color: #333333;
    margin-bottom: 24rpx;
  }

  .chapter-list {
    display: flex;
    flex-direction: column;
    gap: 16rpx;

    .chapter-item {
      display: flex;
      align-items: center;
      gap: 20rpx;
      padding: 24rpx 32rpx;
      background: #FFFFFF;
      border-radius: 12rpx;
      border: 2rpx solid transparent;

      &.active {
        border-color: #667eea;
        background: #F0F7FF;
      }

      .chapter-num {
        width: 48rpx;
        height: 48rpx;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #667eea;
        color: #FFFFFF;
        border-radius: 50%;
        font-size: 24rpx;
        flex-shrink: 0;
      }

      .chapter-name {
        font-size: 32rpx;
        color: #333333;
        flex: 1;
      }
    }
  }
}

.content-section {
  padding: 0 32rpx;
  margin-bottom: 32rpx;

  .section-title {
    font-size: 36rpx;
    font-weight: 600;
    color: #333333;
    margin-bottom: 24rpx;
  }

  .content-text {
    background: #FFFFFF;
    padding: 40rpx;
    border-radius: 16rpx;
    font-size: 36rpx;
    line-height: 1.8;
    color: #333333;
    white-space: pre-wrap;
  }
}

.actions-section {
  display: flex;
  gap: 24rpx;
  padding: 0 32rpx;

  .action-btn {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 16rpx;
    padding: 32rpx;
    background: #FFFFFF;
    border-radius: 16rpx;
    border: 2rpx solid #EBEDF0;

    &.share {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border-color: transparent;

      .action-text {
        color: #FFFFFF;
      }
    }

    .action-icon {
      font-size: 40rpx;
    }

    .action-text {
      font-size: 32rpx;
      color: #666666;
    }
  }
}

.bottom-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 24rpx 32rpx;
  background: #FFFFFF;
  border-top: 1rpx solid #EBEDF0;

  .bottom-btn {
    width: 100%;
    height: 88rpx;
    line-height: 88rpx;
    font-size: 36rpx;
    color: #666666;
    background: #F7F8FA;
    border: none;
    border-radius: 44rpx;
  }
}
</style>
