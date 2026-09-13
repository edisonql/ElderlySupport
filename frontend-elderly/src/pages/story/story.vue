<template>
  <view class="story-page">
    <!-- 顶部标题 -->
    <view class="page-header">
      <image class="header-bg" src="/static/header-elderly.jpg" mode="aspectFill"></image>
      <view class="header-overlay"></view>
      <view class="header-content">
        <text class="header-title">我的故事</text>
        <text class="header-subtitle">记录生活中的美好时刻</text>
      </view>
      <view class="header-decoration"></view>
    </view>

    <!-- 标签筛选 -->
    <scroll-view class="tag-scroll" scroll-x show-scrollbar="false">
      <view class="tag-list">
        <view
          v-for="tag in tags"
          :key="tag"
          class="tag-item touchable"
          :class="{ active: selectedTag === tag }"
          @click="selectTag(tag)"
        >
          {{ tag }}
        </view>
      </view>
    </scroll-view>

    <!-- 故事列表 -->
    <scroll-view
      class="story-list"
      scroll-y
      @scrolltolower="loadMore"
      refresher-enabled
      :refresher-triggered="refreshing"
      @refresherrefresh="onRefresh"
    >
      <view
        v-for="story in stories"
        :key="story.id"
        class="story-card touchable"
        @click="goToDetail(story.id)"
      >
        <!-- 作者信息 -->
        <view class="story-header">
          <image
            class="avatar"
            :src="story.author?.avatar || '/static/avatar-default.png'"
            mode="aspectFill"
          ></image>
          <view class="author-info">
            <text class="author-name">{{ story.author?.nickname }}</text>
            <text class="publish-time">{{ formatTime(story.publishedAt) }}</text>
          </view>
        </view>

        <!-- 故事内容 -->
        <view class="story-content">
          <text class="story-title">{{ story.title }}</text>
          <text class="story-text">{{ story.content }}</text>
          
          <!-- 图片 -->
          <view v-if="story.images && story.images.length > 0" class="story-images">
            <image
              v-for="(img, index) in story.images.slice(0, 3)"
              :key="index"
              class="story-image"
              :class="{ 'single-image': story.images.length === 1 }"
              :src="img"
              mode="aspectFill"
              @click.stop="previewImage(story.images, index)"
            ></image>
            <view v-if="story.images.length > 3" class="more-images">
              <text class="more-count">+{{ story.images.length - 3 }}</text>
            </view>
          </view>

          <!-- 标签 -->
          <view v-if="story.tags && story.tags.length > 0" class="story-tags">
            <text
              v-for="tag in story.tags"
              :key="tag"
              class="tag"
            >
              #{{ tag }}
            </text>
          </view>
        </view>

        <!-- 底部操作 -->
        <view class="story-footer">
          <view class="action-item touchable" @click.stop="likeStory(story)">
            <text class="icon">❤️</text>
            <text class="count">{{ story.likeCount || 0 }}</text>
          </view>
          <view class="action-item">
            <text class="icon">💬</text>
            <text class="count">{{ story.commentCount || 0 }}</text>
          </view>
          <view class="action-item">
            <text class="icon">👁️</text>
            <text class="count">{{ story.viewCount || 0 }}</text>
          </view>
        </view>
      </view>

      <!-- 加载状态 -->
      <view v-if="loading" class="loading-more">
        <view class="loading-dots">
          <view class="dot"></view>
          <view class="dot"></view>
          <view class="dot"></view>
        </view>
        <text class="loading-text">加载中...</text>
      </view>
      
      <view v-if="!hasMore && stories.length > 0" class="no-more">
        <view class="divider-line"></view>
        <text class="no-more-text">已经到底了</text>
        <view class="divider-line"></view>
      </view>

      <!-- 空状态 -->
      <view v-if="stories.length === 0 && !loading" class="empty-state">
        <view class="empty-illustration">
          <text class="empty-icon">📖</text>
        </view>
        <text class="empty-title">还没有故事</text>
        <text class="empty-text">记录您的精彩人生，与家人朋友分享</text>
        <button class="create-btn touchable" @click="goToCreate">
          <text class="btn-icon">+</text>
          <text class="btn-text">记录第一个故事</text>
        </button>
      </view>
    </scroll-view>

    <!-- 发布按钮 -->
    <view class="fab-btn touchable" @click="goToCreate">
      <text class="fab-icon">+</text>
    </view>
  </view>
</template>

<script>
import api from '@/common/api.js';
import { 
  formatRelativeTime, 
  showError, 
  showSuccess,
  eventBus,
  EVENTS,
  refreshManager,
  listOptimistic,
} from '@/common/utils.js';

export default {
  data() {
    return {
      stories: [],
      tags: ['全部', '童年', '家庭', '工作', '爱好', '旅行', '回忆'],
      selectedTag: '全部',
      page: 1,
      limit: 10,
      loading: false,
      refreshing: false,
      hasMore: true,
    };
  },

  onLoad() {
    this.loadStories();
    this.setupEventListeners();
  },

  onShow() {
    const needsRefresh = refreshManager.checkAndClear('/pages/story/story');
    if (needsRefresh || this.page === 1) {
      this.refreshStories();
    }
  },

  onUnload() {
    this.cleanupEventListeners();
  },

  methods: {
    async loadStories() {
      if (this.loading || !this.hasMore) return;

      try {
        this.loading = true;
        const params = {
          page: this.page,
          limit: this.limit,
        };

        if (this.selectedTag !== '全部') {
          params.tag = this.selectedTag;
        }

        const result = await api.story.list(params);
        
        if (this.page === 1) {
          this.stories = result.data.list;
        } else {
          this.stories = [...this.stories, ...result.data.list];
        }

        this.hasMore = this.page < result.data.totalPages;
      } catch (error) {
        console.error('加载故事失败:', error);
      } finally {
        this.loading = false;
        this.refreshing = false;
      }
    },

    async refreshStories() {
      this.page = 1;
      this.hasMore = true;
      this.stories = [];
      await this.loadStories();
    },

    onRefresh() {
      this.refreshing = true;
      this.refreshStories();
    },

    loadMore() {
      if (!this.loading && this.hasMore) {
        this.page++;
        this.loadStories();
      }
    },

    selectTag(tag) {
      if (this.selectedTag === tag) return;
      
      this.selectedTag = tag;
      this.refreshStories();
    },

    async likeStory(story) {
      if (story._liking) return;
      
      const originalCount = story.likeCount || 0;
      const tempCount = originalCount + 1;
      
      try {
        story._liking = true;
        story.likeCount = tempCount;
        
        await api.story.like(story.id);
        
        eventBus.emit(EVENTS.STORY_LIKED, {
          storyId: story.id,
          likeCount: tempCount,
        });
        
        showSuccess('点赞成功');
      } catch (error) {
        console.error('点赞失败:', error);
        story.likeCount = originalCount;
        showError('点赞失败');
      } finally {
        story._liking = false;
      }
    },
    
    setupEventListeners() {
      eventBus.on(EVENTS.STORY_CREATED, this.handleStoryCreated);
      eventBus.on(EVENTS.STORY_DELETED, this.handleStoryDeleted);
      eventBus.on(EVENTS.STORY_UPDATED, this.handleStoryUpdated);
    },
    
    cleanupEventListeners() {
      eventBus.off(EVENTS.STORY_CREATED, this.handleStoryCreated);
      eventBus.off(EVENTS.STORY_DELETED, this.handleStoryDeleted);
      eventBus.off(EVENTS.STORY_UPDATED, this.handleStoryUpdated);
    },
    
    handleStoryCreated(data) {
      if (this.page === 1 && this.selectedTag === '全部') {
        const exists = this.stories.some(s => s.id === data.story.id);
        if (!exists) {
          this.stories = [data.story, ...this.stories];
        }
      }
    },
    
    handleStoryDeleted(data) {
      this.stories = listOptimistic.remove(this.stories, data.storyId, 'id');
    },
    
    handleStoryUpdated(data) {
      this.stories = listOptimistic.update(this.stories, data.storyId, data.updates, 'id');
    },

    previewImage(images, current) {
      uni.previewImage({
        urls: images,
        current: current,
      });
    },

    formatTime(time) {
      return formatRelativeTime(time);
    },

    goToDetail(id) {
      uni.navigateTo({
        url: `/pages/story/detail?id=${id}`,
      });
    },

    goToCreate() {
      uni.navigateTo({
        url: '/pages/story/create',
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

.story-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: $bg-page;
}

// 页面头部
.page-header {
  background: $primary;
  padding: 60rpx 40rpx 48rpx;
  position: relative;
  overflow: hidden;

  .header-bg {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    z-index: 0;
  }

  .header-overlay {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: linear-gradient(rgba(45, 90, 74, 0.25), rgba(61, 122, 100, 0.3));
    z-index: 1;
  }

  .header-content {
    position: relative;
    z-index: 2;

    .header-title {
      display: block;
      font-size: 48rpx;
      font-weight: 700;
      color: #FFFFFF;
      margin-bottom: 12rpx;
      letter-spacing: 2rpx;
    }

    .header-subtitle {
      display: block;
      font-size: 30rpx;
      color: rgba(255, 255, 255, 0.85);
    }
  }

  .header-decoration {
    position: absolute;
    top: -60rpx;
    right: -60rpx;
    width: 200rpx;
    height: 200rpx;
    background: rgba(255, 255, 255, 0.08);
    border-radius: 50%;
    z-index: 1;
  }
}

// 标签滚动
.tag-scroll {
  background: $bg-card;
  padding: 20rpx 0;
  border-bottom: 2rpx solid $bg-soft;
}

.tag-list {
  display: flex;
  padding: 0 32rpx;
  white-space: nowrap;

  .tag-item {
    flex-shrink: 0;
    padding: 16rpx 36rpx;
    margin-right: 20rpx;
    font-size: 30rpx;
    font-weight: 500;
    color: $text-secondary;
    background: $bg-warm;
    border-radius: 40rpx;
    border: 2rpx solid transparent;
    transition: all 0.3s ease;

    &.active {
      color: #FFFFFF;
      background: $primary;
      border-color: $primary;
    }

    &:last-child {
      margin-right: 32rpx;
    }
  }
}

// 故事列表
.story-list {
  flex: 1;
  padding: 24rpx 32rpx 160rpx;
}

.story-card {
  background: $bg-card;
  border-radius: 24rpx;
  padding: 32rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 6rpx 24rpx rgba(45, 90, 74, 0.06);

  .story-header {
    display: flex;
    align-items: center;
    margin-bottom: 24rpx;

    .avatar {
      width: 88rpx;
      height: 88rpx;
      border-radius: 50%;
      margin-right: 20rpx;
      border: 3rpx solid $bg-soft;
    }

    .author-info {
      flex: 1;

      .author-name {
        display: block;
        font-size: 34rpx;
        font-weight: 600;
        color: $text-primary;
        margin-bottom: 8rpx;
      }

      .publish-time {
        display: block;
        font-size: 26rpx;
        color: $text-muted;
      }
    }
  }

  .story-content {
    .story-title {
      display: block;
      font-size: 40rpx;
      font-weight: 700;
      color: $text-primary;
      line-height: 1.4;
      margin-bottom: 16rpx;
    }

    .story-text {
      display: block;
      font-size: 34rpx;
      color: $text-secondary;
      line-height: 1.8;
      margin-bottom: 24rpx;
      overflow: hidden;
      text-overflow: ellipsis;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
    }

    .story-images {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12rpx;
      margin-bottom: 24rpx;

      .story-image {
        width: 100%;
        height: 180rpx;
        border-radius: 16rpx;
        object-fit: cover;

        &.single-image {
          grid-column: span 3;
          height: 360rpx;
        }
      }

      .more-images {
        position: relative;
        background: rgba(0, 0, 0, 0.5);
        border-radius: 16rpx;
        display: flex;
        align-items: center;
        justify-content: center;

        .more-count {
          font-size: 36rpx;
          font-weight: 600;
          color: #FFFFFF;
        }
      }
    }

    .story-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 12rpx;

      .tag {
        font-size: 28rpx;
        color: $primary;
        background: rgba(45, 90, 74, 0.08);
        padding: 8rpx 16rpx;
        border-radius: 8rpx;
      }
    }
  }

  .story-footer {
    display: flex;
    align-items: center;
    gap: 48rpx;
    padding-top: 24rpx;
    margin-top: 8rpx;
    border-top: 2rpx solid $bg-soft;

    .action-item {
      display: flex;
      align-items: center;
      gap: 10rpx;

      .icon {
        font-size: 32rpx;
      }

      .count {
        font-size: 28rpx;
        color: $text-muted;
        font-weight: 500;
      }
    }
  }
}

// 加载状态
.loading-more {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40rpx 0;

  .loading-dots {
    display: flex;
    gap: 12rpx;
    margin-bottom: 16rpx;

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
    font-size: 28rpx;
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

.no-more {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 48rpx 0;
  gap: 24rpx;

  .divider-line {
    width: 80rpx;
    height: 2rpx;
    background: $bg-soft;
  }

  .no-more-text {
    font-size: 26rpx;
    color: $text-muted;
  }
}

// 空状态
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 120rpx 40rpx;

  .empty-illustration {
    width: 200rpx;
    height: 200rpx;
    background: $bg-warm;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 40rpx;

    .empty-icon {
      font-size: 80rpx;
    }
  }

  .empty-title {
    font-size: 40rpx;
    font-weight: 700;
    color: $text-primary;
    margin-bottom: 16rpx;
  }

  .empty-text {
    font-size: 30rpx;
    color: $text-muted;
    margin-bottom: 48rpx;
    text-align: center;
  }

  .create-btn {
    display: flex;
    align-items: center;
    padding: 24rpx 56rpx;
    font-size: 34rpx;
    font-weight: 600;
    color: #FFFFFF;
    background: linear-gradient(135deg, $primary 0%, $primary-light 100%);
    border-radius: 48rpx;
    border: none;
    box-shadow: 0 12rpx 32rpx rgba(45, 90, 74, 0.25);

    .btn-icon {
      font-size: 40rpx;
      margin-right: 12rpx;
    }
  }
}

// FAB按钮
.fab-btn {
  position: fixed;
  right: 40rpx;
  bottom: 180rpx;
  width: 120rpx;
  height: 120rpx;
  background: linear-gradient(135deg, $primary 0%, $primary-light 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 12rpx 36rpx rgba(45, 90, 74, 0.35);
  z-index: 100;

  .fab-icon {
    font-size: 56rpx;
    font-weight: 300;
    color: #FFFFFF;
  }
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
