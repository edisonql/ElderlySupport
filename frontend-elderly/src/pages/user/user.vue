<template>
  <view class="profile-page">
    <!-- 用户信息卡片 -->
    <view class="user-card">
      <view class="user-header" @click="goToEdit">
        <image
          class="avatar"
          :src="userInfo.avatar || '/static/avatar-default.png'"
          mode="aspectFill"
        ></image>
        <view class="user-info">
          <text class="user-name">{{ userInfo.nickname || '未设置昵称' }}</text>
          <text class="user-phone">{{ formatPhone(userInfo.phone) }}</text>
        </view>
        <text class="edit-icon">></text>
      </view>

      <!-- 数据统计 -->
      <view class="stats-row">
        <view class="stat-item">
          <text class="stat-value">{{ stats.storyCount }}</text>
          <text class="stat-label">故事</text>
        </view>
        <view class="stat-item">
          <text class="stat-value">{{ stats.healthRecordCount }}</text>
          <text class="stat-label">健康记录</text>
        </view>
        <view class="stat-item">
          <text class="stat-value">{{ stats.conversationCount }}</text>
          <text class="stat-label">AI对话</text>
        </view>
      </view>
    </view>

    <!-- 功能列表 -->
    <view class="menu-section">
      <view class="menu-item" @click="goToFamily">
        <view class="menu-icon">👨‍👩‍👧‍👦</view>
        <text class="menu-text">家人关联</text>
        <text class="menu-arrow">></text>
      </view>
      <view class="menu-item" @click="goToSettings">
        <view class="menu-icon">⚙️</view>
        <text class="menu-text">设置</text>
        <text class="menu-arrow">></text>
      </view>
    </view>

    <view class="menu-section">
      <view class="menu-item" @click="goToHelp">
        <view class="menu-icon">❓</view>
        <text class="menu-text">帮助与反馈</text>
        <text class="menu-arrow">></text>
      </view>
      <view class="menu-item" @click="goToAbout">
        <view class="menu-icon">ℹ️</view>
        <text class="menu-text">关于长者伴</text>
        <text class="menu-arrow">></text>
      </view>
    </view>

    <!-- 退出登录 -->
    <view class="logout-section">
      <button class="logout-btn" @click="logout">退出登录</button>
    </view>
  </view>
</template>

<script>
import { getUserInfo, clearUserData, showSuccess } from '@/common/utils.js';

export default {
  data() {
    return {
      userInfo: {},
      stats: {
        storyCount: 0,
        healthRecordCount: 0,
        conversationCount: 0,
      },
    };
  },

  onShow() {
    this.loadUserInfo();
    this.loadStats();
  },

  methods: {
    // 加载用户信息
    loadUserInfo() {
      const info = getUserInfo();
      if (info) {
        this.userInfo = info;
      }
    },

    // 加载统计数据
    async loadStats() {
      try {
        // TODO: 调用API获取统计数据
        this.stats = {
          storyCount: 5,
          healthRecordCount: 23,
          conversationCount: 8,
        };
      } catch (error) {
        console.error('加载统计数据失败:', error);
      }
    },

    // 格式化手机号
    formatPhone(phone) {
      if (!phone) return '';
      return phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2');
    },

    // 退出登录
    logout() {
      uni.showModal({
        title: '提示',
        content: '确定要退出登录吗？',
        success: (res) => {
          if (res.confirm) {
            clearUserData();
            showSuccess('已退出登录');
            
            setTimeout(() => {
              uni.reLaunch({
                url: '/pages/login/login',
              });
            }, 1000);
          }
        },
      });
    },

    // 导航方法
    goToEdit() {
      uni.showToast({
        title: '功能开发中',
        icon: 'none',
      });
    },

    goToFamily() {
      uni.showToast({
        title: '功能开发中',
        icon: 'none',
      });
    },

    goToSettings() {
      uni.showToast({
        title: '功能开发中',
        icon: 'none',
      });
    },

    goToHelp() {
      uni.showToast({
        title: '功能开发中',
        icon: 'none',
      });
    },

    goToAbout() {
      uni.showModal({
        title: '关于长者伴',
        content: '长者伴 v1.0.0\n\n专为老年人打造的智能生活服务平台\n\n让生活更美好！',
        showCancel: false,
      });
    },
  },
};
</script>

<style lang="scss" scoped>
.profile-page {
  min-height: 100vh;
  background: #F7F8FA;
  padding-bottom: 120rpx;
}

.user-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 60rpx 40rpx 40rpx;
  margin-bottom: 32rpx;

  .user-header {
    display: flex;
    align-items: center;
    margin-bottom: 48rpx;

    .avatar {
      width: 120rpx;
      height: 120rpx;
      border-radius: 50%;
      border: 4rpx solid rgba(255, 255, 255, 0.3);
      margin-right: 24rpx;
    }

    .user-info {
      flex: 1;

      .user-name {
        display: block;
        font-size: 40rpx;
        font-weight: 600;
        color: #FFFFFF;
        margin-bottom: 12rpx;
      }

      .user-phone {
        display: block;
        font-size: 28rpx;
        color: rgba(255, 255, 255, 0.8);
      }
    }

    .edit-icon {
      font-size: 36rpx;
      color: #FFFFFF;
    }
  }

  .stats-row {
    display: flex;
    background: rgba(255, 255, 255, 0.15);
    border-radius: 16rpx;
    padding: 32rpx 0;

    .stat-item {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      border-right: 1rpx solid rgba(255, 255, 255, 0.2);

      &:last-child {
        border-right: none;
      }

      .stat-value {
        font-size: 48rpx;
        font-weight: 600;
        color: #FFFFFF;
        margin-bottom: 12rpx;
      }

      .stat-label {
        font-size: 28rpx;
        color: rgba(255, 255, 255, 0.8);
      }
    }
  }
}

.menu-section {
  background: #FFFFFF;
  margin: 0 32rpx 24rpx;
  border-radius: 16rpx;
  overflow: hidden;

  .menu-item {
    display: flex;
    align-items: center;
    padding: 32rpx 24rpx;
    border-bottom: 1rpx solid #F2F3F5;

    &:last-child {
      border-bottom: none;
    }

    .menu-icon {
      width: 64rpx;
      height: 64rpx;
      font-size: 40rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #F7F8FA;
      border-radius: 12rpx;
      margin-right: 24rpx;
    }

    .menu-text {
      flex: 1;
      font-size: 36rpx;
      color: #333333;
    }

    .menu-arrow {
      font-size: 32rpx;
      color: #999999;
    }
  }
}

.logout-section {
  padding: 0 32rpx;

  .logout-btn {
    width: 100%;
    height: 88rpx;
    line-height: 88rpx;
    font-size: 36rpx;
    font-weight: 500;
    color: #FF6B6B;
    background: #FFFFFF;
    border-radius: 16rpx;
    border: none;
  }
}
</style>


