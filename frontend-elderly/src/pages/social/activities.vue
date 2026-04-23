<template>
  <view class="activities-page">
    <scroll-view
      class="activity-list"
      scroll-y
      @scrolltolower="loadMore"
      refresher-enabled
      :refresher-triggered="refreshing"
      @refresherrefresh="onRefresh"
    >
      <view
        v-for="activity in activities"
        :key="activity.id"
        class="activity-card"
        @click="goToDetail(activity.id)"
      >
        <image
          class="activity-cover"
          :src="activity.coverImage || 'https://picsum.photos/400/300?random=act'"
          mode="aspectFill"
        ></image>
        <view class="activity-info">
          <text class="activity-title">{{ activity.title }}</text>
          <text class="activity-desc">{{ activity.description || activity.location }}</text>
          <view class="activity-meta">
            <text class="meta-item">⏰ {{ formatTime(activity.startTime) }}</text>
            <text class="meta-item">📍 {{ activity.location }}</text>
          </view>
          <view class="activity-footer">
            <text class="participants">👥 {{ activity.participantCount || 0 }}人报名</text>
            <view class="join-btn" :class="{ joined: activity.isJoined }" @click.stop="handleJoin(activity)">
              {{ activity.isJoined ? '已报名' : '我要报名' }}
            </view>
          </view>
        </view>
      </view>

      <view v-if="loading" class="loading-more">
        <text class="loading-text">加载中...</text>
      </view>
      <view v-if="!hasMore && activities.length > 0" class="no-more">
        <text class="no-more-text">没有更多了</text>
      </view>

      <view v-if="activities.length === 0 && !loading" class="empty-state">
        <text class="empty-icon">🎉</text>
        <text class="empty-text">暂无活动</text>
        <text class="empty-hint">敬请期待</text>
      </view>
    </scroll-view>
  </view>
</template>

<script>
import api from '@/common/api.js';

export default {
  data() {
    return {
      activities: [],
      page: 1,
      pageSize: 10,
      total: 0,
      loading: false,
      refreshing: false,
      hasMore: true,
    };
  },

  onLoad() {
    this.loadActivities();
  },

  methods: {
    async loadActivities() {
      if (this.loading) return;
      this.loading = true;

      try {
        const res = await api.social.activities.list({
          page: this.page,
          pageSize: this.pageSize,
          status: 1,
        });
        const data = res.data || {};
        const list = data.list || [];

        if (this.page === 1) {
          this.activities = list;
        } else {
          this.activities = [...this.activities, ...list];
        }

        this.total = data.total || 0;
        this.hasMore = this.activities.length < this.total;
      } catch (err) {
        if (this.page === 1) this.activities = [];
      } finally {
        this.loading = false;
        this.refreshing = false;
      }
    },

    loadMore() {
      if (!this.hasMore || this.loading) return;
      this.page++;
      this.loadActivities();
    },

    onRefresh() {
      this.refreshing = true;
      this.page = 1;
      this.hasMore = true;
      this.loadActivities();
    },

    formatTime(date) {
      if (!date) return '';
      const d = new Date(date);
      return `${d.getMonth() + 1}月${d.getDate()}日 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    },

    goToDetail(id) {
      uni.navigateTo({
        url: `/pages/social/activity-detail?id=${id}`,
      });
    },

    async handleJoin(activity) {
      if (activity.isJoined) return;

      const token = uni.getStorageSync('token');
      if (!token) {
        uni.showToast({ title: '请先登录', icon: 'none' });
        uni.navigateTo({ url: '/pages/login/login' });
        return;
      }

      try {
        await api.social.activities.join(activity.id);
        uni.showToast({ title: '报名成功', icon: 'success' });
        activity.isJoined = true;
        activity.participantCount = (activity.participantCount || 0) + 1;
      } catch (err) {
        console.error('报名失败:', err);
      }
    },
  },
};
</script>

<style lang="scss" scoped>
.activities-page {
  min-height: 100vh;
  background: #F7F8FA;
  padding: 24rpx 32rpx 120rpx;
}

.activity-list {
  height: calc(100vh - 48rpx);
}

.activity-card {
  background: #FFFFFF;
  border-radius: 16rpx;
  overflow: hidden;
  margin-bottom: 24rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);

  .activity-cover {
    width: 100%;
    height: 320rpx;
    background: #E8E8E8;
  }

  .activity-info {
    padding: 24rpx;

    .activity-title {
      display: block;
      font-size: 36rpx;
      font-weight: 500;
      color: #333333;
      margin-bottom: 12rpx;
    }

    .activity-desc {
      display: block;
      font-size: 28rpx;
      color: #666666;
      margin-bottom: 16rpx;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .activity-meta {
      display: flex;
      flex-direction: column;
      gap: 8rpx;
      margin-bottom: 16rpx;

      .meta-item {
        font-size: 26rpx;
        color: #999999;
      }
    }

    .activity-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;

      .participants {
        font-size: 26rpx;
        color: #999999;
      }

      .join-btn {
        padding: 12rpx 28rpx;
        font-size: 26rpx;
        color: #2D7FF9;
        border: 1rpx solid #2D7FF9;
        border-radius: 32rpx;

        &.joined {
          background: #E8E8E8;
          color: #999999;
          border-color: transparent;
        }
      }
    }
  }
}

.loading-more,
.no-more {
  padding: 32rpx 0;
  text-align: center;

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
  padding: 120rpx 0;

  .empty-icon {
    font-size: 128rpx;
    margin-bottom: 32rpx;
  }

  .empty-text {
    font-size: 36rpx;
    color: #666666;
    margin-bottom: 16rpx;
  }

  .empty-hint {
    font-size: 28rpx;
    color: #999999;
  }
}
</style>
