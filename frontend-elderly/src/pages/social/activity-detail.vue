<template>
  <view class="activity-page">
    <scroll-view class="content-scroll" scroll-y>
      <!-- 封面 -->
      <view class="cover-section">
        <image
          class="cover-image"
          :src="activity.coverImage || 'https://picsum.photos/400/300?random=activity'"
          mode="aspectFill"
        ></image>
      </view>

      <!-- 活动信息 -->
      <view class="info-section">
        <text class="activity-title">{{ activity.title }}</text>
        <text v-if="activity.description" class="activity-desc">{{ activity.description }}</text>

        <view class="info-row">
          <text class="info-icon">⏰</text>
          <text class="info-text">{{ formatTimeRange(activity.startTime, activity.endTime) }}</text>
        </view>
        <view class="info-row">
          <text class="info-icon">📍</text>
          <text class="info-text">{{ activity.location || '待定' }}</text>
        </view>
        <view class="info-row">
          <text class="info-icon">👥</text>
          <text class="info-text">
            已报名 {{ activity.participantCount || 0 }} 人
            <text v-if="activity.maxParticipants">/ {{ activity.maxParticipants }} 人</text>
          </text>
        </view>
        <view v-if="!activity.isFree && activity.fee" class="info-row">
          <text class="info-icon">💰</text>
          <text class="info-text">费用 ¥{{ activity.fee }}</text>
        </view>
      </view>

      <!-- 所属小组 -->
      <view
        v-if="activity.group"
        class="group-section"
        @click="goToGroup(activity.groupId)"
      >
        <image
          class="group-cover"
          :src="activity.group.coverImage || 'https://picsum.photos/80/80?random=group'"
          mode="aspectFill"
        ></image>
        <view class="group-info">
          <text class="group-name">{{ activity.group.name }}</text>
          <text class="group-link">进入小组 ></text>
        </view>
      </view>
    </scroll-view>

    <!-- 底部报名按钮 -->
    <view class="footer-bar">
      <view
        class="join-btn"
        :class="{ joined: activity.isJoined }"
        @click="handleJoin"
      >
        {{ activity.isJoined ? '已报名' : '我要报名' }}
      </view>
    </view>
  </view>
</template>

<script>
import api from '@/common/api.js';

export default {
  data() {
    return {
      activityId: '',
      activity: {},
    };
  },

  onLoad(options) {
    this.activityId = options.id || '';
    if (this.activityId) {
      this.loadDetail();
    }
  },

  methods: {
    async loadDetail() {
      try {
        const res = await api.social.activities.detail(this.activityId);
        this.activity = res.data || {};
      } catch (err) {
        console.error('加载活动详情失败:', err);
        uni.showToast({
          title: '加载失败',
          icon: 'none',
        });
      }
    },

    formatTimeRange(start, end) {
      if (!start) return '待定';
      const s = new Date(start);
      let str = `${s.getFullYear()}-${String(s.getMonth() + 1).padStart(2, '0')}-${String(s.getDate()).padStart(2, '0')} ${String(s.getHours()).padStart(2, '0')}:${String(s.getMinutes()).padStart(2, '0')}`;
      if (end) {
        const e = new Date(end);
        str += ` - ${String(e.getHours()).padStart(2, '0')}:${String(e.getMinutes()).padStart(2, '0')}`;
      }
      return str;
    },

    goToGroup(groupId) {
      uni.navigateTo({
        url: `/pages/social/group-detail?id=${groupId}`,
      });
    },

    async handleJoin() {
      if (this.activity.isJoined) return;

      const token = uni.getStorageSync('token');
      if (!token) {
        uni.showToast({ title: '请先登录', icon: 'none' });
        uni.navigateTo({ url: '/pages/login/login' });
        return;
      }

      try {
        await api.social.activities.join(this.activityId);
        uni.showToast({
          title: '报名成功',
          icon: 'success',
        });
        this.activity.isJoined = true;
        this.activity.participantCount = (this.activity.participantCount || 0) + 1;
      } catch (err) {
        console.error('报名失败:', err);
      }
    },
  },
};
</script>

<style lang="scss" scoped>
.activity-page {
  min-height: 100vh;
  background: #F7F8FA;
  padding-bottom: 140rpx;
}

.content-scroll {
  height: calc(100vh - 120rpx);
}

.cover-section {
  height: 360rpx;
  background: #E8E8E8;

  .cover-image {
    width: 100%;
    height: 100%;
  }
}

.info-section {
  padding: 32rpx;
  background: #FFFFFF;
  margin-bottom: 24rpx;

  .activity-title {
    display: block;
    font-size: 40rpx;
    font-weight: 600;
    color: #333333;
    margin-bottom: 16rpx;
  }

  .activity-desc {
    display: block;
    font-size: 30rpx;
    color: #666666;
    line-height: 1.6;
    margin-bottom: 24rpx;
  }

  .info-row {
    display: flex;
    align-items: flex-start;
    margin-bottom: 20rpx;

    .info-icon {
      font-size: 36rpx;
      margin-right: 16rpx;
    }

    .info-text {
      flex: 1;
      font-size: 30rpx;
      color: #333333;
    }
  }
}

.group-section {
  display: flex;
  align-items: center;
  padding: 24rpx 32rpx;
  background: #FFFFFF;
  margin: 0 32rpx;
  border-radius: 16rpx;

  .group-cover {
    width: 80rpx;
    height: 80rpx;
    border-radius: 12rpx;
    margin-right: 24rpx;
  }

  .group-info {
    flex: 1;

    .group-name {
      display: block;
      font-size: 30rpx;
      font-weight: 500;
      color: #333333;
    }

    .group-link {
      font-size: 26rpx;
      color: #2D7FF9;
    }
  }
}

.footer-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 24rpx 32rpx;
  padding-bottom: calc(24rpx + env(safe-area-inset-bottom));
  background: #FFFFFF;
  box-shadow: 0 -4rpx 16rpx rgba(0, 0, 0, 0.06);

  .join-btn {
    width: 100%;
    text-align: center;
    padding: 28rpx 0;
    font-size: 34rpx;
    font-weight: 500;
    color: #FFFFFF;
    background: #2D7FF9;
    border-radius: 16rpx;

    &.joined {
      background: #E8E8E8;
      color: #999999;
    }
  }
}
</style>
