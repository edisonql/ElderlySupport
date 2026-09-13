<template>
  <view class="profile-page">
    <!-- 用户信息卡片 -->
    <view class="user-card">
      <image class="header-bg" src="/static/header-elderly.jpg" mode="aspectFill"></image>
      <view class="header-overlay"></view>
      <view class="card-bg-decoration"></view>
      <view class="user-header touchable" @click="goToEdit">
        <view class="avatar-container">
          <image
            class="avatar"
            :src="userInfo.avatar || '/static/avatar-default.png'"
            mode="aspectFill"
          ></image>
          <view class="avatar-badge">
            <text class="badge-icon">✏️</text>
          </view>
        </view>
        <view class="user-info">
          <text class="user-name">{{ userInfo.nickname || '未设置昵称' }}</text>
          <view class="user-phone-row">
            <text class="phone-icon">📱</text>
            <text class="user-phone">{{ formatPhone(userInfo.phone) }}</text>
          </view>
        </view>
      </view>

      <!-- 数据统计 -->
      <view class="stats-row">
        <view class="stat-item touchable">
          <view class="stat-icon story-stat">📖</view>
          <text class="stat-value">{{ stats.storyCount }}</text>
          <text class="stat-label">故事</text>
        </view>
        <view class="stat-divider"></view>
        <view class="stat-item touchable">
          <view class="stat-icon health-stat">❤️</view>
          <text class="stat-value">{{ stats.healthRecordCount }}</text>
          <text class="stat-label">健康记录</text>
        </view>
        <view class="stat-divider"></view>
        <view class="stat-item touchable">
          <view class="stat-icon ai-stat">🤖</view>
          <text class="stat-value">{{ stats.conversationCount }}</text>
          <text class="stat-label">AI对话</text>
        </view>
      </view>
    </view>

    <!-- 功能菜单 -->
    <view class="menu-section">
      <view class="section-title">常用功能</view>
      <view class="menu-card">
        <view class="menu-item touchable" @click="goToFamily">
          <view class="menu-icon family-icon">
            <text class="icon-text">👨‍👩‍👧</text>
          </view>
          <view class="menu-content">
            <text class="menu-text">家人关联</text>
            <text class="menu-desc">邀请家人一起关注健康</text>
          </view>
          <view class="menu-arrow">
            <text class="arrow-icon">›</text>
          </view>
        </view>
        
        <view class="menu-item touchable" @click="goToSettings">
          <view class="menu-icon settings-icon">
            <text class="icon-text">⚙️</text>
          </view>
          <view class="menu-content">
            <text class="menu-text">设置</text>
            <text class="menu-desc">字体大小、通知提醒等</text>
          </view>
          <view class="menu-arrow">
            <text class="arrow-icon">›</text>
          </view>
        </view>
      </view>
    </view>

    <view class="menu-section">
      <view class="section-title">帮助与支持</view>
      <view class="menu-card">
        <view class="menu-item touchable" @click="goToHelp">
          <view class="menu-icon help-icon">
            <text class="icon-text">❓</text>
          </view>
          <view class="menu-content">
            <text class="menu-text">帮助与反馈</text>
            <text class="menu-desc">使用问题、意见反馈</text>
          </view>
          <view class="menu-arrow">
            <text class="arrow-icon">›</text>
          </view>
        </view>
        
        <view class="menu-item touchable" @click="goToAbout">
          <view class="menu-icon about-icon">
            <text class="icon-text">ℹ️</text>
          </view>
          <view class="menu-content">
            <text class="menu-text">关于长者伴</text>
            <text class="menu-desc">版本信息、法律声明</text>
          </view>
          <view class="menu-arrow">
            <text class="arrow-icon">›</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 退出登录 -->
    <view class="logout-section">
      <button class="logout-btn touchable" @click="logout">
        <text class="logout-icon">🚪</text>
        <text class="logout-text">退出登录</text>
      </button>
    </view>

    <!-- 版本号 -->
    <view class="version-info">
      <text class="version-text">长者伴 v1.0.0</text>
    </view>
  </view>
</template>

<script>
import api from '@/common/api.js';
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
    loadUserInfo() {
      const info = getUserInfo();
      if (info) {
        this.userInfo = info;
      }
    },

    async loadStats() {
      try {
        const res = await api.user.profile();
        const profile = res.data || res;
        this.stats = {
          storyCount: profile.storyCount || 0,
          healthRecordCount: profile.healthRecordCount || 0,
          conversationCount: profile.conversationCount || 0,
        };
        // 同时更新本地用户信息
        if (profile.nickname || profile.avatar) {
          this.userInfo.nickname = profile.nickname || this.userInfo.nickname;
          this.userInfo.avatar = profile.avatar || this.userInfo.avatar;
          this.userInfo.phone = profile.phone || this.userInfo.phone;
        }
      } catch (error) {
        console.error('加载统计数据失败:', error);
      }
    },

    formatPhone(phone) {
      if (!phone) return '';
      return phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2');
    },

    logout() {
      uni.showModal({
        title: '提示',
        content: '确定要退出登录吗？',
        confirmText: '退出',
        confirmColor: '#D64545',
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

    goToEdit() {
      uni.navigateTo({
        url: '/pages/user/profile-edit',
      });
    },

    goToFamily() {
      uni.navigateTo({
        url: '/pages/user/family',
      });
    },

    goToSettings() {
      uni.navigateTo({
        url: '/pages/user/settings',
      });
    },

    goToHelp() {
      const phone = import.meta.env.VITE_CUSTOMER_SERVICE_PHONE || '';
      const email = import.meta.env.VITE_CUSTOMER_SERVICE_EMAIL || '';
      const content = phone || email
        ? [
            phone ? `客服热线：${phone}` : '',
            email ? `客服邮箱：${email}` : '',
          ].filter(Boolean).join('\n\n')
        : '客服信息尚未配置，请稍后再试';
      uni.showModal({
        title: '帮助与反馈',
        content,
        showCancel: false,
        confirmText: '知道了',
        confirmColor: '#2D5A4A',
      });
    },

    goToAbout() {
      uni.showModal({
        title: '关于长者伴',
        content: '长者伴 v1.0.0\n\n专为老年人打造的智能生活服务平台\n\n让生活更美好！',
        showCancel: false,
        confirmText: '知道了',
        confirmColor: '#2D5A4A',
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

.profile-page {
  min-height: 100vh;
  background: $bg-page;
  padding-bottom: 140rpx;
}

// 用户卡片
.user-card {
  background: $primary;
  padding: 72rpx 40rpx 48rpx;
  margin-bottom: 32rpx;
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

  .card-bg-decoration {
    position: absolute;
    top: -80rpx;
    right: -80rpx;
    width: 280rpx;
    height: 280rpx;
    background: rgba(255, 255, 255, 0.08);
    border-radius: 50%;
    z-index: 1;
  }

  .user-header {
    display: flex;
    align-items: center;
    margin-bottom: 48rpx;
    position: relative;
    z-index: 2;

    .avatar-container {
      position: relative;
      margin-right: 28rpx;

      .avatar {
        width: 140rpx;
        height: 140rpx;
        border-radius: 50%;
        border: 6rpx solid rgba(255, 255, 255, 0.3);
        box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.15);
      }

      .avatar-badge {
        position: absolute;
        bottom: 0;
        right: 0;
        width: 44rpx;
        height: 44rpx;
        background: $bg-card;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.1);

        .badge-icon {
          font-size: 24rpx;
        }
      }
    }

    .user-info {
      flex: 1;

      .user-name {
        display: block;
        font-size: 44rpx;
        font-weight: 700;
        color: #FFFFFF;
        margin-bottom: 12rpx;
        letter-spacing: 2rpx;
      }

      .user-phone-row {
        display: flex;
        align-items: center;

        .phone-icon {
          font-size: 24rpx;
          margin-right: 8rpx;
        }

        .user-phone {
          font-size: 30rpx;
          color: rgba(255, 255, 255, 0.85);
        }
      }
    }
  }

  .stats-row {
    display: flex;
    align-items: center;
    background: rgba(255, 255, 255, 0.15);
    backdrop-filter: blur(10px);
    border-radius: 24rpx;
    padding: 32rpx 20rpx;
    position: relative;
    z-index: 2;

    .stat-item {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;

      .stat-icon {
        font-size: 36rpx;
        margin-bottom: 12rpx;
      }

      .stat-value {
        font-size: 44rpx;
        font-weight: 700;
        color: #FFFFFF;
        margin-bottom: 8rpx;
      }

      .stat-label {
        font-size: 26rpx;
        color: rgba(255, 255, 255, 0.8);
      }
    }

    .stat-divider {
      width: 2rpx;
      height: 60rpx;
      background: rgba(255, 255, 255, 0.2);
    }
  }
}

// 菜单区域
.menu-section {
  padding: 0 32rpx;
  margin-bottom: 28rpx;

  .section-title {
    font-size: 30rpx;
    font-weight: 600;
    color: $text-muted;
    margin-bottom: 16rpx;
    padding-left: 8rpx;
  }

  .menu-card {
    background: $bg-card;
    border-radius: 24rpx;
    overflow: hidden;
    box-shadow: 0 6rpx 20rpx rgba(45, 90, 74, 0.05);
  }

  .menu-item {
    display: flex;
    align-items: center;
    padding: 32rpx 28rpx;
    border-bottom: 2rpx solid $bg-soft;

    &:last-child {
      border-bottom: none;
    }

    .menu-icon {
      width: 72rpx;
      height: 72rpx;
      border-radius: 18rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-right: 24rpx;

      .icon-text {
        font-size: 36rpx;
      }

      &.family-icon {
        background: rgba(82, 183, 136, 0.12);
      }

      &.settings-icon {
        background: rgba(91, 143, 185, 0.12);
      }

      &.help-icon {
        background: rgba(224, 123, 57, 0.12);
      }

      &.about-icon {
        background: rgba(45, 90, 74, 0.12);
      }
    }

    .menu-content {
      flex: 1;

      .menu-text {
        display: block;
        font-size: 36rpx;
        font-weight: 600;
        color: $text-primary;
        margin-bottom: 8rpx;
      }

      .menu-desc {
        display: block;
        font-size: 26rpx;
        color: $text-muted;
      }
    }

    .menu-arrow {
      .arrow-icon {
        font-size: 44rpx;
        color: $text-muted;
        font-weight: 300;
      }
    }
  }
}

// 退出登录
.logout-section {
  padding: 0 32rpx;
  margin-top: 48rpx;

  .logout-btn {
    width: 100%;
    height: 100rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    background: $bg-card;
    border-radius: 24rpx;
    border: 2rpx solid #F5D5D5;
    box-shadow: 0 6rpx 20rpx rgba(214, 69, 69, 0.06);

    .logout-icon {
      font-size: 32rpx;
      margin-right: 12rpx;
    }

    .logout-text {
      font-size: 36rpx;
      font-weight: 600;
      color: #D64545;
    }
  }
}

// 版本信息
.version-info {
  text-align: center;
  margin-top: 48rpx;
  padding-bottom: 32rpx;

  .version-text {
    font-size: 26rpx;
    color: $text-muted;
  }
}

// 触控反馈
.touchable {
  transition: transform 0.15s ease, opacity 0.15s ease;
  
  &:active {
    transform: scale(0.98);
    opacity: 0.9;
  }
}
</style>
