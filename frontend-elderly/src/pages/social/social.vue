<template>
  <view class="social-page">
    <!-- 顶部标题 -->
    <view class="header">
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
            :src="activity.coverImage || 'https://picsum.photos/400/300?random=act'"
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
      <view class="empty-section">
        <text class="empty-hint">功能开发中，敬请期待...</text>
      </view>
    </view>
  </view>
</template>

<script>
import api from '@/common/api.js';

export default {
  data() {
    return {
      activities: [],
      activitiesLoading: false,
    };
  },

  onLoad() {
    this.loadActivities();
  },

  onShow() {
    this.loadActivities();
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
      uni.showToast({
        title: '功能开发中',
        icon: 'none',
      });
    },

    goToGroups() {
      uni.navigateTo({
        url: '/pages/social/groups',
      });
    },

    goToMoments() {
      uni.showToast({
        title: '功能开发中',
        icon: 'none',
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
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 60rpx 40rpx 40rpx;
  color: #FFFFFF;

  .header-title {
    display: block;
    font-size: 48rpx;
    font-weight: 600;
    margin-bottom: 16rpx;
  }

  .header-subtitle {
    display: block;
    font-size: 32rpx;
    opacity: 0.9;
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


