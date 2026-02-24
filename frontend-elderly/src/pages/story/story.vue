<template>
  <view class="story-page">
    <!-- 标签筛选 -->
    <scroll-view class="tag-scroll" scroll-x>
      <view class="tag-list">
        <view
          v-for="tag in tags"
          :key="tag"
          class="tag-item"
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
        class="story-card"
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
              :src="img"
              mode="aspectFill"
              @click.stop="previewImage(story.images, index)"
            ></image>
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
          <view class="action-item" @click.stop="likeStory(story)">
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
        <text class="loading-text">加载中...</text>
      </view>
      
      <view v-if="!hasMore && stories.length > 0" class="no-more">
        <text class="no-more-text">没有更多了</text>
      </view>

      <!-- 空状态 -->
      <view v-if="stories.length === 0 && !loading" class="empty-state">
        <text class="empty-icon">📖</text>
        <text class="empty-text">还没有故事</text>
        <button class="create-btn" @click="goToCreate">记录第一个故事</button>
      </view>
    </scroll-view>

    <!-- 发布按钮 -->
    <view class="fab-btn" @click="goToCreate">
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
  counterOptimistic,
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
    // 检查是否需要刷新
    const needsRefresh = refreshManager.checkAndClear('/pages/story/story');
    if (needsRefresh || this.page === 1) {
      this.refreshStories();
    }
  },

  onUnload() {
    // 清理事件监听
    this.cleanupEventListeners();
  },

  methods: {
    // 加载故事列表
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

    // 刷新列表
    async refreshStories() {
      this.page = 1;
      this.hasMore = true;
      this.stories = [];
      await this.loadStories();
    },

    // 下拉刷新
    onRefresh() {
      this.refreshing = true;
      this.refreshStories();
    },

    // 加载更多
    loadMore() {
      if (!this.loading && this.hasMore) {
        this.page++;
        this.loadStories();
      }
    },

    // 选择标签
    selectTag(tag) {
      if (this.selectedTag === tag) return;
      
      this.selectedTag = tag;
      this.refreshStories();
    },

    // 点赞故事（乐观更新）
    async likeStory(story) {
      // 防止重复点赞
      if (story._liking) return;
      
      const originalCount = story.likeCount || 0;
      const tempCount = originalCount + 1;
      
      try {
        // 标记正在点赞
        story._liking = true;
        
        // 乐观更新：立即增加点赞数
        story.likeCount = tempCount;
        
        // 调用API
        await api.story.like(story.id);
        
        // API成功，发送事件通知其他页面
        eventBus.emit(EVENTS.STORY_LIKED, {
          storyId: story.id,
          likeCount: tempCount,
        });
        
        showSuccess('点赞成功');
      } catch (error) {
        console.error('点赞失败:', error);
        
        // API失败，回滚点赞数
        story.likeCount = originalCount;
        showError('点赞失败');
      } finally {
        story._liking = false;
      }
    },
    
    // 设置事件监听
    setupEventListeners() {
      // 监听故事创建事件
      eventBus.on(EVENTS.STORY_CREATED, this.handleStoryCreated);
      
      // 监听故事删除事件
      eventBus.on(EVENTS.STORY_DELETED, this.handleStoryDeleted);
      
      // 监听故事更新事件
      eventBus.on(EVENTS.STORY_UPDATED, this.handleStoryUpdated);
    },
    
    // 清理事件监听
    cleanupEventListeners() {
      eventBus.off(EVENTS.STORY_CREATED, this.handleStoryCreated);
      eventBus.off(EVENTS.STORY_DELETED, this.handleStoryDeleted);
      eventBus.off(EVENTS.STORY_UPDATED, this.handleStoryUpdated);
    },
    
    // 处理故事创建事件
    handleStoryCreated(data) {
      // 如果在第一页且是"全部"标签，添加新故事到列表顶部
      if (this.page === 1 && this.selectedTag === '全部') {
        // 检查是否已存在（避免重复添加）
        const exists = this.stories.some(s => s.id === data.story.id);
        if (!exists) {
          this.stories = [data.story, ...this.stories];
        }
      }
    },
    
    // 处理故事删除事件
    handleStoryDeleted(data) {
      this.stories = listOptimistic.remove(this.stories, data.storyId, 'id');
    },
    
    // 处理故事更新事件
    handleStoryUpdated(data) {
      this.stories = listOptimistic.update(this.stories, data.storyId, data.updates, 'id');
    },

    // 预览图片
    previewImage(images, current) {
      uni.previewImage({
        urls: images,
        current: current,
      });
    },

    // 格式化时间
    formatTime(time) {
      return formatRelativeTime(time);
    },

    // 跳转到详情
    goToDetail(id) {
      uni.navigateTo({
        url: `/pages/story/detail?id=${id}`,
      });
    },

    // 跳转到创建页面
    goToCreate() {
      uni.navigateTo({
        url: '/pages/story/create',
      });
    },
  },
};
</script>

<style lang="scss" scoped>
.story-page {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #F7F8FA;
}

.tag-scroll {
  background: #FFFFFF;
  padding: 16rpx 0;
  border-bottom: 1rpx solid #EBEDF0;
}

.tag-list {
  display: flex;
  padding: 0 32rpx;
  white-space: nowrap;

  .tag-item {
    flex-shrink: 0;
    padding: 12rpx 32rpx;
    margin-right: 16rpx;
    font-size: 32rpx;
    color: #666666;
    background: #F7F8FA;
    border-radius: 40rpx;

    &.active {
      color: #FFFFFF;
      background: #1989FA;
    }
  }
}

.story-list {
  flex: 1;
  padding: 16rpx 32rpx 32rpx;
}

.story-card {
  background: #FFFFFF;
  border-radius: 16rpx;
  padding: 32rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);

  .story-header {
    display: flex;
    align-items: center;
    margin-bottom: 24rpx;

    .avatar {
      width: 80rpx;
      height: 80rpx;
      border-radius: 50%;
      margin-right: 24rpx;
    }

    .author-info {
      flex: 1;

      .author-name {
        display: block;
        font-size: 32rpx;
        font-weight: 500;
        color: #333333;
        margin-bottom: 8rpx;
      }

      .publish-time {
        display: block;
        font-size: 28rpx;
        color: #999999;
      }
    }
  }

  .story-content {
    .story-title {
      display: block;
      font-size: 40rpx;
      font-weight: 600;
      color: #333333;
      line-height: 1.4;
      margin-bottom: 16rpx;
    }

    .story-text {
      display: block;
      font-size: 36rpx;
      color: #666666;
      line-height: 1.8;
      margin-bottom: 24rpx;
    }

    .story-images {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 16rpx;
      margin-bottom: 24rpx;

      .story-image {
        width: 100%;
        height: 200rpx;
        border-radius: 12rpx;
      }
    }

    .story-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 16rpx;

      .tag {
        font-size: 28rpx;
        color: #1989FA;
      }
    }
  }

  .story-footer {
    display: flex;
    align-items: center;
    gap: 48rpx;
    padding-top: 24rpx;
    border-top: 1rpx solid #F2F3F5;

    .action-item {
      display: flex;
      align-items: center;
      gap: 12rpx;

      .icon {
        font-size: 36rpx;
      }

      .count {
        font-size: 28rpx;
        color: #999999;
      }
    }
  }
}

.loading-more,
.no-more {
  text-align: center;
  padding: 32rpx 0;

  .loading-text,
  .no-more-text {
    font-size: 28rpx;
    color: #999999;
  }
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 200rpx 0;

  .empty-icon {
    font-size: 128rpx;
    margin-bottom: 32rpx;
  }

  .empty-text {
    font-size: 32rpx;
    color: #999999;
    margin-bottom: 48rpx;
  }

  .create-btn {
    padding: 24rpx 64rpx;
    font-size: 36rpx;
    color: #FFFFFF;
    background: #1989FA;
    border-radius: 48rpx;
    border: none;
  }
}

.fab-btn {
  position: fixed;
  right: 48rpx;
  bottom: 160rpx;
  width: 120rpx;
  height: 120rpx;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8rpx 24rpx rgba(102, 126, 234, 0.4);

  .fab-icon {
    font-size: 64rpx;
    font-weight: 300;
    color: #FFFFFF;
  }
}
</style>


