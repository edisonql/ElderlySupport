<template>
  <view class="autobiography-page">
    <!-- 顶部操作 -->
    <view class="header-section">
      <view class="header-card">
        <view class="header-icon">📖</view>
        <view class="header-text">
          <text class="header-title">人生自传</text>
          <text class="header-desc">将您发布的多个故事，整理成一本完整的人生自传</text>
        </view>
      </view>

      <view class="generate-btn" @click="generateAutobiography" :class="{ disabled: generating }">
        <text class="btn-icon">✨</text>
        <text class="btn-text">{{ generating ? '生成中...' : '生成我的自传' }}</text>
      </view>
    </view>

    <!-- 自传列表 -->
    <view class="list-section">
      <view class="section-title">我的自传</view>

      <view v-if="loading" class="loading-state">
        <text>加载中...</text>
      </view>

      <view v-else-if="autobiographies.length === 0" class="empty-state">
        <text class="empty-icon">📚</text>
        <text class="empty-text">还没有自传</text>
        <text class="empty-desc">点击上方按钮，将您的故事整理成自传</text>
      </view>

      <view v-else class="auto-list">
        <view
          v-for="item in autobiographies"
          :key="item.id"
          class="auto-item"
          @click="goDetail(item.id)"
        >
          <view class="auto-cover">
            <text class="cover-icon">📖</text>
            <view v-if="item.videoStatus === 1" class="video-badge generating">生成中</view>
            <view v-else-if="item.hasVideo" class="video-badge">有视频</view>
          </view>
          <view class="auto-info">
            <text class="auto-title">{{ item.title }}</text>
            <view class="auto-meta">
              <text class="meta-item">{{ item.chapterCount }}个章节</text>
              <text class="meta-item">{{ item.wordCount }}字</text>
            </view>
            <text class="auto-time">{{ formatTime(item.createdAt) }}</text>
          </view>
          <view class="auto-actions">
            <view
              v-if="item.videoStatus !== 1"
              class="action-btn"
              @click.stop="generateVideo(item)"
            >
              <text class="action-icon">🎬</text>
              <text class="action-text">{{ item.hasVideo ? '重新生成' : '生成视频' }}</text>
            </view>
            <view v-else class="action-btn disabled">
              <text class="action-icon">⏳</text>
              <text class="action-text">生成中</text>
            </view>
            <view class="action-btn delete" @click.stop="deleteAutobiography(item)">
              <text class="action-icon">🗑️</text>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 底部操作 -->
    <view class="bottom-bar">
      <button class="bottom-btn" @click="goBack">返回</button>
    </view>
  </view>
</template>

<script>
import api from '@/common/api.js';
import { showError, showSuccess, showLoading, hideLoading } from '@/common/utils.js';

export default {
  data() {
    return {
      autobiographies: [],
      loading: false,
      generating: false,
      page: 1,
      limit: 10,
      hasMore: true,
    };
  },

  onLoad() {
    this.loadAutobiographies();
  },

  methods: {
    async loadAutobiographies() {
      if (this.loading) return;
      this.loading = true;

      try {
        const result = await api.storyAi.getAutobiographies({
          page: this.page,
          limit: this.limit,
        });

        this.autobiographies = result.data.list;
        this.hasMore = this.page < result.data.totalPages;
      } catch (error) {
        console.error('加载自传失败:', error);
        showError('加载失败');
      } finally {
        this.loading = false;
      }
    },

    async generateAutobiography() {
      if (this.generating) return;

      try {
        this.generating = true;
        showLoading('AI正在整理您的故事...');

        const result = await api.storyAi.generateAutobiography({
          title: '',
          voiceStyle: 1,
          privacy: 1,
        });

        hideLoading();
        showSuccess('自传生成成功！');

        // 跳转到详情
        setTimeout(() => {
          uni.navigateTo({
            url: `/pages/story/autobiography-detail?id=${result.data.autobiographyId}`,
          });
        }, 1000);
      } catch (error) {
        hideLoading();
        console.error('生成自传失败:', error);
        showError(error.message || '生成失败，请稍后重试');
      } finally {
        this.generating = false;
      }
    },

    async generateVideo(item) {
      try {
        showLoading('提交视频生成任务...');
        const result = await api.storyAi.generateVideo({
          autobiographyId: item.id,
        });
        hideLoading();
        item.videoStatus = 1;
        showSuccess('视频生成任务已提交，约5-10分钟完成');
      } catch (error) {
        hideLoading();
        showError(error.message || '提交失败');
      }
    },

    async deleteAutobiography(item) {
      uni.showModal({
        title: '确认删除',
        content: '确定要删除这本自传吗？删除后不可恢复。',
        success: async (res) => {
          if (res.confirm) {
            try {
              await api.storyAi.deleteAutobiography(item.id);
              showSuccess('删除成功');
              this.loadAutobiographies();
            } catch (error) {
              showError('删除失败');
            }
          }
        },
      });
    },

    goDetail(id) {
      uni.navigateTo({
        url: `/pages/story/autobiography-detail?id=${id}`,
      });
    },

    goBack() {
      uni.navigateBack();
    },

    formatTime(time) {
      if (!time) return '';
      const date = new Date(time);
      return `${date.getMonth() + 1}月${date.getDate()}日`;
    },
  },
};
</script>

<style lang="scss" scoped>
.autobiography-page {
  min-height: 100vh;
  background: #F7F8FA;
  padding-bottom: 160rpx;
}

.header-section {
  padding: 32rpx;

  .header-card {
    display: flex;
    align-items: center;
    gap: 24rpx;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    padding: 40rpx;
    border-radius: 24rpx;
    margin-bottom: 32rpx;

    .header-icon {
      font-size: 80rpx;
    }

    .header-text {
      flex: 1;

      .header-title {
        display: block;
        font-size: 44rpx;
        font-weight: 600;
        color: #FFFFFF;
        margin-bottom: 12rpx;
      }

      .header-desc {
        font-size: 28rpx;
        color: rgba(255, 255, 255, 0.8);
        line-height: 1.5;
      }
    }
  }

  .generate-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 16rpx;
    background: #FFFFFF;
    padding: 32rpx;
    border-radius: 16rpx;
    border: 2rpx dashed #667eea;

    &.disabled {
      opacity: 0.6;
    }

    .btn-icon {
      font-size: 40rpx;
    }

    .btn-text {
      font-size: 36rpx;
      color: #667eea;
      font-weight: 500;
    }
  }
}

.list-section {
  padding: 0 32rpx;

  .section-title {
    font-size: 36rpx;
    font-weight: 600;
    color: #333333;
    margin-bottom: 24rpx;
  }

  .loading-state,
  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 80rpx 0;
    color: #999999;

    .empty-icon {
      font-size: 80rpx;
      margin-bottom: 24rpx;
    }

    .empty-text {
      font-size: 36rpx;
      margin-bottom: 12rpx;
    }

    .empty-desc {
      font-size: 28rpx;
      color: #CCCCCC;
    }
  }

  .auto-list {
    display: flex;
    flex-direction: column;
    gap: 24rpx;

    .auto-item {
      display: flex;
      gap: 24rpx;
      background: #FFFFFF;
      padding: 32rpx;
      border-radius: 16rpx;

      .auto-cover {
        position: relative;
        width: 160rpx;
        height: 200rpx;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        border-radius: 12rpx;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;

        .cover-icon {
          font-size: 64rpx;
        }

        .video-badge {
          position: absolute;
          bottom: 8rpx;
          right: 8rpx;
          background: #FF6B6B;
          color: #FFFFFF;
          font-size: 20rpx;
          padding: 4rpx 8rpx;
          border-radius: 4rpx;

          &.generating {
            background: #F59E0B;
          }
        }
      }

      .auto-info {
        flex: 1;
        display: flex;
        flex-direction: column;
        justify-content: space-between;

        .auto-title {
          font-size: 36rpx;
          font-weight: 500;
          color: #333333;
          line-height: 1.4;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .auto-meta {
          display: flex;
          gap: 16rpx;
          margin-top: 12rpx;

          .meta-item {
            font-size: 24rpx;
            color: #666666;
            background: #F7F8FA;
            padding: 8rpx 16rpx;
            border-radius: 8rpx;
          }
        }

        .auto-time {
          font-size: 24rpx;
          color: #999999;
        }
      }

      .auto-actions {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        align-items: flex-end;

        .action-btn {
          display: flex;
          align-items: center;
          gap: 8rpx;
          padding: 12rpx 20rpx;
          background: #F7F8FA;
          border-radius: 8rpx;

          &.delete {
            background: transparent;
          }

          &.disabled {
            opacity: 0.6;
          }

          .action-icon {
            font-size: 28rpx;
          }

          .action-text {
            font-size: 24rpx;
            color: #666666;
          }
        }
      }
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
