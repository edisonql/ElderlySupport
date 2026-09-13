<template>
  <view class="social-page">
    <!-- 顶部标题 -->
    <view class="header">
      <image class="header-bg" src="/static/header-elderly.jpg" mode="aspectFill"></image>
      <view class="header-overlay"></view>
      <text class="header-title">社交圈子</text>
      <text class="header-subtitle">与朋友分享生活点滴</text>
    </view>

    <!-- 功能入口 -->
    <view class="quick-actions">
      <view class="action-item" @click="goToActivities">
        <view class="action-icon">🎉</view>
        <text class="action-text">活动</text>
      </view>
      <view class="action-item" @click="goToFriends">
        <view class="action-icon">👥</view>
        <text class="action-text">好友</text>
      </view>
      <view class="action-item" @click="goToGroups">
        <view class="action-icon">👨‍👩‍👧‍👦</view>
        <text class="action-text">群组</text>
      </view>
      <view class="action-item" @click="goToMoments">
        <view class="action-icon">📸</view>
        <text class="action-text">动态</text>
      </view>
    </view>

    <!-- 推荐活动 -->
    <view class="section">
      <view class="section-header">
        <text class="section-title">🎯 推荐活动</text>
        <text class="more" @click="goToActivities">更多 ></text>
      </view>
      <view v-if="activities.length > 0" class="activity-list">
        <view
          v-for="activity in activities"
          :key="activity.id"
          class="activity-card"
          @click="goToActivityDetail(activity.id)"
        >
          <image
            class="activity-image"
            :src="activity.coverImage || ''"
            mode="aspectFill"
          ></image>
          <view class="activity-info">
            <text class="activity-title">{{ activity.title }}</text>
            <text class="activity-desc">{{ activity.description || activity.location }}</text>
            <view class="activity-footer">
              <text class="activity-time">{{ formatActivityTime(activity.startTime) }}</text>
              <text class="activity-count">{{ activity.participantCount || 0 }}人参加</text>
            </view>
          </view>
        </view>
      </view>
      <view v-else-if="!activitiesLoading" class="empty-section">
        <text class="empty-hint">暂无推荐活动</text>
      </view>
    </view>

    <!-- 好友动态 -->
    <view class="section">
      <view class="section-header">
        <text class="section-title">👥 好友动态</text>
        <text class="more" @click="goToMoments">更多 ></text>
      </view>
      <view v-if="moments.length > 0" class="moment-list">
        <view
          v-for="moment in moments"
          :key="moment.id"
          class="moment-card"
          @click="goToMomentDetail(moment.id)"
        >
          <view class="moment-header">
            <image
              class="avatar"
              :src="moment.user?.avatar || '/static/avatar-default.png'"
              mode="aspectFill"
            ></image>
            <view class="user-info">
              <text class="username">{{ moment.user?.nickname || '匿名用户' }}</text>
              <text class="time">{{ formatRelativeTime(moment.createdAt) }}</text>
            </view>
          </view>
          <text class="moment-content">{{ moment.content }}</text>
          <view v-if="moment.images && moment.images.length > 0" class="moment-images">
            <image
              v-for="(img, idx) in moment.images.slice(0, 3)"
              :key="idx"
              class="moment-image"
              :src="img"
              mode="aspectFill"
            ></image>
          </view>
          <view class="moment-actions">
            <view class="action-btn">
              <text class="icon">❤️</text>
              <text class="count">{{ moment.likeCount || 0 }}</text>
            </view>
            <view class="action-btn">
              <text class="icon">💬</text>
              <text class="count">{{ moment.commentCount || 0 }}</text>
            </view>
          </view>
        </view>
      </view>
      <view v-else-if="!momentsLoading" class="empty-section">
        <text class="empty-hint">还没有动态，快来发布第一条吧</text>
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
      activities: [],
      activitiesLoading: false,
      moments: [],
      momentsLoading: false,
    };
  },

  onLoad() {
    this.loadActivities();
    this.loadMoments();
  },

  onShow() {
    this.loadActivities();
    this.loadMoments();
  },

  methods: {
    async loadActivities() {
      this.activitiesLoading = true;
      try {
        const res = await api.social.activities.list({
          page: 1,
          pageSize: 5,
          status: 1,
        });
        this.activities = (res.data?.list || []).slice(0, 5);
      } catch (err) {
        this.activities = [];
      } finally {
        this.activitiesLoading = false;
      }
    },

    async loadMoments() {
      this.momentsLoading = true;
      try {
        const res = await api.social.moments.list({
          page: 1,
          pageSize: 3,
        });
        this.moments = (res.data?.list || []).slice(0, 3);
      } catch (err) {
        this.moments = [];
      } finally {
        this.momentsLoading = false;
      }
    },

    formatRelativeTime,

    formatActivityTime(date) {
      if (!date) return '';
      const d = new Date(date);
      const now = new Date();
      const diff = d - now;
      const days = Math.floor(diff / (24 * 60 * 60 * 1000));
      if (days === 0) return `今天 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      if (days === 1) return `明天 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      if (days < 7) return `本周${['日', '一', '二', '三', '四', '五', '六'][d.getDay()]} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      return `${d.getMonth() + 1}月${d.getDate()}日`;
    },

    goToActivities() {
      uni.navigateTo({
        url: '/pages/social/activities',
      });
    },

    goToFriends() {
      uni.navigateTo({
        url: '/pages/social/friends',
      });
    },

    goToGroups() {
      uni.navigateTo({
        url: '/pages/social/groups',
      });
    },

    goToMoments() {
      uni.navigateTo({
        url: '/pages/social/moments',
      });
    },

    goToMomentDetail(id) {
      uni.navigateTo({
        url: `/pages/social/moments?id=${id}`,
      });
    },

    goToActivityDetail(id) {
      uni.navigateTo({
        url: `/pages/social/activity-detail?id=${id}`,
      });
    },
  },
};
</script>

<style lang="scss" scoped>
.social-page {
  min-height: 100vh;
  background: #F7F8FA;
  padding-bottom: 120rpx;
}

.header {
  background: #2D5A4A;
  padding: 60rpx 40rpx 40rpx;
  color: #FFFFFF;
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

  .header-title {
    display: block;
    font-size: 48rpx;
    font-weight: 600;
    margin-bottom: 16rpx;
    position: relative;
    z-index: 2;
  }

  .header-subtitle {
    display: block;
    font-size: 32rpx;
    opacity: 0.9;
    position: relative;
    z-index: 2;
  }
}

.quick-actions {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 24rpx;
  padding: 32rpx;

  .action-item {
    display: flex;
    flex-direction: column;
    align-items: center;

    .action-icon {
      width: 96rpx;
      height: 96rpx;
      background: #FFFFFF;
      border-radius: 24rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 48rpx;
      margin-bottom: 16rpx;
      box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
    }

    .action-text {
      font-size: 28rpx;
      color: #666666;
    }
  }
}

.section {
  padding: 0 32rpx 32rpx;

  .section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 24rpx;

    .section-title {
      font-size: 40rpx;
      font-weight: 600;
      color: #333333;
    }

    .more {
      font-size: 28rpx;
      color: #999999;
    }
  }
}

.activity-list {
  .activity-card {
    background: #FFFFFF;
    border-radius: 16rpx;
    overflow: hidden;
    margin-bottom: 24rpx;
    box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);

    .activity-image {
      width: 100%;
      height: 320rpx;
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
        font-size: 32rpx;
        color: #666666;
        margin-bottom: 16rpx;
      }

      .activity-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;

        .activity-time,
        .activity-count {
          font-size: 28rpx;
          color: #999999;
        }
      }
    }
  }
}

.moment-list {
  .moment-card {
    background: #FFFFFF;
    border-radius: 16rpx;
    padding: 24rpx;
    margin-bottom: 24rpx;
    box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);

    .moment-header {
      display: flex;
      align-items: center;
      margin-bottom: 16rpx;

      .avatar {
        width: 80rpx;
        height: 80rpx;
        border-radius: 50%;
        margin-right: 24rpx;
      }

      .user-info {
        flex: 1;

        .username {
          display: block;
          font-size: 32rpx;
          font-weight: 500;
          color: #333333;
          margin-bottom: 8rpx;
        }

        .time {
          display: block;
          font-size: 28rpx;
          color: #999999;
        }
      }
    }

    .moment-content {
      display: block;
      font-size: 36rpx;
      color: #333333;
      line-height: 1.6;
      margin-bottom: 16rpx;
    }

    .moment-images {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 16rpx;
      margin-bottom: 16rpx;

      .moment-image {
        width: 100%;
        height: 200rpx;
        border-radius: 12rpx;
      }
    }

    .moment-actions {
      display: flex;
      gap: 48rpx;
      padding-top: 16rpx;
      border-top: 1rpx solid #F2F3F5;

      .action-btn {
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
}

.empty-section {
  padding: 48rpx 0;
  text-align: center;

  .empty-hint {
    font-size: 28rpx;
    color: #999999;
  }
}
</style>


