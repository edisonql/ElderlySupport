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
      <view class="activity-list">
        <view
          v-for="activity in activities"
          :key="activity.id"
          class="activity-card"
          @click="goToActivityDetail(activity.id)"
        >
          <image
            class="activity-image"
            :src="activity.image"
            mode="aspectFill"
          ></image>
          <view class="activity-info">
            <text class="activity-title">{{ activity.title }}</text>
            <text class="activity-desc">{{ activity.description }}</text>
            <view class="activity-footer">
              <text class="activity-time">{{ activity.time }}</text>
              <text class="activity-count">{{ activity.participants }}人参加</text>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 好友动态 -->
    <view class="section">
      <view class="section-header">
        <text class="section-title">👥 好友动态</text>
        <text class="more" @click="goToMoments">更多 ></text>
      </view>
      <view class="moment-list">
        <view
          v-for="moment in moments"
          :key="moment.id"
          class="moment-card"
        >
          <view class="moment-header">
            <image
              class="avatar"
              :src="moment.avatar"
              mode="aspectFill"
            ></image>
            <view class="user-info">
              <text class="username">{{ moment.username }}</text>
              <text class="time">{{ moment.time }}</text>
            </view>
          </view>
          <text class="moment-content">{{ moment.content }}</text>
          <view v-if="moment.images" class="moment-images">
            <image
              v-for="(img, index) in moment.images"
              :key="index"
              class="moment-image"
              :src="img"
              mode="aspectFill"
            ></image>
          </view>
          <view class="moment-actions">
            <view class="action-btn">
              <text class="icon">👍</text>
              <text class="count">{{ moment.likes }}</text>
            </view>
            <view class="action-btn">
              <text class="icon">💬</text>
              <text class="count">{{ moment.comments }}</text>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 空状态提示 -->
    <view v-if="activities.length === 0 && moments.length === 0" class="empty-state">
      <text class="empty-icon">👥</text>
      <text class="empty-text">暂无社交动态</text>
      <text class="empty-hint">功能开发中，敬请期待...</text>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      activities: [
        // 示例数据
        {
          id: 1,
          title: '周末太极拳活动',
          description: '一起来公园练太极，强身健体',
          time: '本周六 08:00',
          participants: 12,
          image: 'https://picsum.photos/400/300?random=1',
        },
        {
          id: 2,
          title: '书法交流会',
          description: '书法爱好者聚会，交流心得',
          time: '本周日 14:00',
          participants: 8,
          image: 'https://picsum.photos/400/300?random=2',
        },
      ],
      moments: [
        {
          id: 1,
          username: '张大爷',
          avatar: 'https://picsum.photos/100/100?random=3',
          content: '今天天气真好，和老伴一起去公园散步了',
          time: '2小时前',
          likes: 15,
          comments: 3,
          images: ['https://picsum.photos/300/300?random=4'],
        },
        {
          id: 2,
          username: '李阿姨',
          avatar: 'https://picsum.photos/100/100?random=5',
          content: '刚学会用手机拍照，分享一下我家的花',
          time: '5小时前',
          likes: 23,
          comments: 7,
          images: [
            'https://picsum.photos/300/300?random=6',
            'https://picsum.photos/300/300?random=7',
          ],
        },
      ],
    };
  },

  methods: {
    goToActivities() {
      uni.showToast({
        title: '功能开发中',
        icon: 'none',
      });
    },

    goToFriends() {
      uni.showToast({
        title: '功能开发中',
        icon: 'none',
      });
    },

    goToGroups() {
      uni.showToast({
        title: '功能开发中',
        icon: 'none',
      });
    },

    goToMoments() {
      uni.showToast({
        title: '功能开发中',
        icon: 'none',
      });
    },

    goToActivityDetail(id) {
      uni.showToast({
        title: '活动详情开发中',
        icon: 'none',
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


