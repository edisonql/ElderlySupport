<template>
  <view class="home-page">
    <!-- 顶部问候区域 -->
    <view class="header">
      <image class="header-bg" src="/static/header-elderly.jpg" mode="aspectFill"></image>
      <view class="header-overlay"></view>
      <view class="header-content">
        <view class="greeting-section">
          <text class="greeting-time">{{ greeting }}</text>
          <text class="greeting-name">{{ userName }}</text>
          <text class="greeting-wish">祝您健康快乐</text>
        </view>
        <view class="weather-badge">
          <view class="weather-icon">
            <text class="icon-sun"></text>
          </view>
          <text class="weather-text">{{ weather }}</text>
        </view>
      </view>
      <view class="header-decoration"></view>
    </view>

    <!-- 用药提醒卡片 -->
    <view v-if="todayReminders.length > 0" class="reminder-card card">
      <view class="card-header">
        <view class="card-title-group">
          <view class="card-icon reminder-icon">
            <text class="icon-pill"></text>
          </view>
          <text class="card-title">今日用药提醒</text>
        </view>
        <view class="badge-count">{{ todayReminders.length }}次</view>
      </view>
      <view class="reminder-list">
        <view
          v-for="(item, index) in todayReminders"
          :key="index"
          class="reminder-item touchable"
        >
          <view class="medicine-info">
            <text class="medicine-name">{{ item.name }}</text>
            <text class="medicine-dosage">{{ item.dosage }}</text>
            <text class="medicine-time">{{ formatReminderTime(item.plannedTime) }}</text>
          </view>
          <view
            class="check-btn"
            :class="{ checked: item.isTakenToday }"
            @click="toggleMedicine(item)"
          >
            <text v-if="item.isTakenToday" class="check-icon"></text>
            <text class="check-text">{{ item.isTakenToday ? '已服用' : '服用' }}</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 健康数据卡片 -->
    <view class="health-card card">
      <view class="card-header">
        <view class="card-title-group">
          <view class="card-icon health-icon">
            <text class="icon-heart"></text>
          </view>
          <text class="card-title">健康数据</text>
        </view>
        <text class="more-link" @click="goToHealth">查看详情</text>
      </view>
      <view class="health-grid">
        <view class="health-item touchable" @click="addHealthRecord(1)">
          <view class="health-item-icon bp-icon">
            <text class="icon-bp"></text>
          </view>
          <text class="health-label">血压</text>
          <text class="health-value">{{ healthData.bloodPressure || '--' }}</text>
        </view>
        <view class="health-item touchable" @click="addHealthRecord(2)">
          <view class="health-item-icon sugar-icon">
            <text class="icon-sugar"></text>
          </view>
          <text class="health-label">血糖</text>
          <text class="health-value">{{ healthData.bloodSugar || '--' }}</text>
        </view>
        <view class="health-item touchable" @click="addHealthRecord(3)">
          <view class="health-item-icon hr-icon">
            <text class="icon-heartrate"></text>
          </view>
          <text class="health-label">心率</text>
          <text class="health-value">{{ healthData.heartRate || '--' }}</text>
        </view>
        <view class="health-item touchable" @click="addHealthRecord(5)">
          <view class="health-item-icon weight-icon">
            <text class="icon-weight"></text>
          </view>
          <text class="health-label">体重</text>
          <text class="health-value">{{ healthData.weight || '--' }}</text>
        </view>
      </view>
    </view>

    <!-- 快捷功能 -->
    <view class="quick-actions">
      <view class="action-item touchable" @click="goToStory">
        <view class="action-icon story-action">
          <text class="icon-book"></text>
        </view>
        <text class="action-text">记录故事</text>
      </view>
      <view class="action-item touchable" @click="goToAI">
        <view class="action-icon ai-action">
          <text class="icon-chat"></text>
        </view>
        <text class="action-text">AI陪伴</text>
      </view>
      <view class="action-item touchable" @click="goToHealth">
        <view class="action-icon medicine-action">
          <text class="icon-medicine"></text>
        </view>
        <text class="action-text">用药管理</text>
      </view>
      <view class="action-item touchable" @click="callFamily">
        <view class="action-icon call-action">
          <text class="icon-phone"></text>
        </view>
        <text class="action-text">呼叫家人</text>
      </view>
    </view>

    <!-- 最新故事 -->
    <view class="story-section">
      <view class="section-header">
        <view class="section-title-group">
          <view class="section-icon">
            <text class="icon-stories"></text>
          </view>
          <text class="section-title">最新故事</text>
        </view>
        <text class="more-link" @click="goToStoryList">更多</text>
      </view>
      <view v-if="stories.length > 0" class="story-list">
        <view
          v-for="story in stories"
          :key="story.id"
          class="story-card touchable"
          @click="goToStoryDetail(story.id)"
        >
          <image
            v-if="story.images && story.images.length > 0"
            class="story-image"
            :src="story.images[0]"
            mode="aspectFill"
          ></image>
          <view v-else class="story-image-placeholder">
            <text class="icon-image"></text>
          </view>
          <view class="story-content">
            <text class="story-title">{{ story.title }}</text>
            <text class="story-text">{{ story.content }}</text>
            <view class="story-footer">
              <text class="story-author">{{ story.author?.nickname }}</text>
              <text class="story-time">{{ formatTime(story.publishedAt) }}</text>
            </view>
          </view>
        </view>
      </view>
      <view v-else class="empty-state">
        <view class="empty-icon">
          <text class="icon-empty"></text>
        </view>
        <text class="empty-text">还没有故事</text>
        <text class="empty-hint">快去记录生活中的美好时刻吧</text>
        <button class="empty-btn touchable" @click="goToStory">开始记录</button>
      </view>
    </view>
  </view>
</template>

<script>
import api from '@/common/api.js';
import { getUserInfo, formatRelativeTime, showError, showSuccess } from '@/common/utils.js';

export default {
  data() {
    return {
      userName: '朋友',
      greeting: '早上好',
      weather: '晴天 25°C',
      todayReminders: [],
      healthData: {
        bloodPressure: null,
        bloodSugar: null,
        heartRate: null,
        weight: null,
      },
      stories: [],
    };
  },

  onLoad() {
    this.initPage();
  },

  onShow() {
    this.loadReminders();
    this.loadHealthData();
  },

  onPullDownRefresh() {
    this.initPage();
    setTimeout(() => {
      uni.stopPullDownRefresh();
    }, 1000);
  },

  methods: {
    async initPage() {
      const userInfo = getUserInfo();
      if (userInfo) {
        this.userName = userInfo.nickname || '朋友';
      }
      
      this.updateGreeting();
      this.loadReminders();
      this.loadHealthData();
      this.loadStories();
    },

    updateGreeting() {
      const hour = new Date().getHours();
      if (hour < 6) {
        this.greeting = '凌晨好';
      } else if (hour < 9) {
        this.greeting = '早上好';
      } else if (hour < 12) {
        this.greeting = '上午好';
      } else if (hour < 14) {
        this.greeting = '中午好';
      } else if (hour < 18) {
        this.greeting = '下午好';
      } else if (hour < 24) {
        this.greeting = '晚上好';
      }
    },

    async loadReminders() {
      try {
        const result = await api.health.reminders();
        this.todayReminders = result.data || [];
      } catch (error) {
        console.error('加载用药提醒失败:', error);
      }
    },

    async loadHealthData() {
      try {
        const result = await api.health.stats(7);
        const stats = result.data;
        
        if (stats.bloodPressure.length > 0) {
          const latest = stats.bloodPressure[stats.bloodPressure.length - 1];
          this.healthData.bloodPressure = `${latest.systolic}/${latest.diastolic}`;
        }
        
        if (stats.bloodSugar.length > 0) {
          const latest = stats.bloodSugar[stats.bloodSugar.length - 1];
          this.healthData.bloodSugar = `${latest.value} mmol/L`;
        }
        
        if (stats.heartRate.length > 0) {
          const latest = stats.heartRate[stats.heartRate.length - 1];
          this.healthData.heartRate = `${latest.value} 次/分`;
        }
        
        if (stats.weight.length > 0) {
          const latest = stats.weight[stats.weight.length - 1];
          this.healthData.weight = `${latest.value} kg`;
        }
      } catch (error) {
        console.error('加载健康数据失败:', error);
      }
    },

    async loadStories() {
      try {
        const result = await api.story.list({ page: 1, limit: 3 });
        this.stories = result.data.list || [];
      } catch (error) {
        console.error('加载故事失败:', error);
      }
    },

    async toggleMedicine(item) {
      try {
        const nextStatus = item.isTakenToday ? 0 : 1;
        await api.health.medicineRecords.create({
          medicineId: Number(item.medicineId),
          plannedTime: item.plannedTime,
          actualTime: nextStatus === 1 ? new Date().toISOString() : null,
          status: nextStatus,
        });

        item.status = nextStatus;
        item.isTakenToday = nextStatus === 1;
        showSuccess(item.isTakenToday ? '已标记为已服用' : '已取消标记');
      } catch (error) {
        console.error('操作失败:', error);
      }
    },

    formatReminderTime(time) {
      if (!time) return '';
      const date = new Date(time);
      if (Number.isNaN(date.getTime())) return '';
      return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
    },

    addHealthRecord(type) {
      uni.setStorageSync('openHealthModalType', type);
      uni.switchTab({
        url: '/pages/health/health',
      });
    },

    formatTime(time) {
      return formatRelativeTime(time);
    },

    goToHealth() {
      uni.switchTab({
        url: '/pages/health/health',
      });
    },

    goToStory() {
      uni.navigateTo({
        url: '/pages/story/create',
      });
    },

    goToAI() {
      uni.navigateTo({
        url: '/pages/ai/chat',
      });
    },

    goToStoryList() {
      uni.switchTab({
        url: '/pages/story/story',
      });
    },

    goToStoryDetail(id) {
      uni.navigateTo({
        url: `/pages/story/detail?id=${id}`,
      });
    },

    async callFamily() {
      try {
        const res = await api.user.family();
        const members = res.data || res;
        const emergencyContact = members.find(m => m.isEmergency) || members[0];
        if (emergencyContact?.family?.phone) {
          uni.showModal({
            title: '呼叫家人',
            content: `是否拨打${emergencyContact.family.nickname || '紧急联系人'}的电话？`,
            confirmText: '拨打',
            confirmColor: '#2D5A4A',
            success: (r) => {
              if (r.confirm) {
                uni.makePhoneCall({
                  phoneNumber: emergencyContact.family.phone,
                });
              }
            },
          });
        } else {
          uni.showToast({
            title: '暂未绑定家人号码，请先设置',
            icon: 'none',
          });
        }
      } catch (error) {
        console.error('获取家人信息失败:', error);
        uni.showToast({
          title: '暂未绑定家人号码',
          icon: 'none',
        });
      }
    },
  },
};
</script>

<style lang="scss" scoped>
// 主题变量
$primary: #2D5A4A;
$primary-light: #3D7A64;
$accent: #E07B39;
$accent-light: #F5A66B;
$success: #52B788;
$warning: #E9A63A;
$error: #D64545;

$text-primary: #1A1A1A;
$text-secondary: #4A4A4A;
$text-muted: #6B6B6B;

$bg-page: #FBF8F4;
$bg-card: #FFFFFF;
$bg-warm: #F5EDE4;
$bg-soft: #F0E8DE;

$border: #E5DDD5;

.home-page {
  min-height: 100vh;
  background: $bg-page;
  padding-bottom: 140rpx;
}

// 头部区域
.header {
  background: $primary;
  padding: 80rpx 40rpx 60rpx;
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
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
  }

  .greeting-section {
    .greeting-time {
      display: block;
      font-size: 52rpx;
      font-weight: 700;
      color: #FFFFFF;
      margin-bottom: 8rpx;
      letter-spacing: 2rpx;
    }

    .greeting-name {
      display: block;
      font-size: 36rpx;
      font-weight: 500;
      color: rgba(255, 255, 255, 0.95);
      margin-bottom: 12rpx;
    }

    .greeting-wish {
      display: block;
      font-size: 28rpx;
      color: rgba(255, 255, 255, 0.8);
      letter-spacing: 1rpx;
    }
  }

  .weather-badge {
    display: flex;
    align-items: center;
    background: rgba(255, 255, 255, 0.2);
    backdrop-filter: blur(10px);
    padding: 16rpx 24rpx;
    border-radius: 40rpx;

    .weather-icon {
      width: 48rpx;
      height: 48rpx;
      margin-right: 12rpx;
      
      .icon-sun::before {
        content: "☀️";
        font-size: 32rpx;
      }
    }

    .weather-text {
      font-size: 28rpx;
      color: #FFFFFF;
      font-weight: 500;
    }
  }

  .header-decoration {
    position: absolute;
    top: -60rpx;
    right: -60rpx;
    width: 240rpx;
    height: 240rpx;
    background: rgba(255, 255, 255, 0.08);
    border-radius: 50%;
    z-index: 1;
  }
}

// 通用卡片样式
.card {
  background: $bg-card;
  margin: 28rpx 32rpx;
  padding: 36rpx;
  border-radius: 28rpx;
  box-shadow: 0 8rpx 32rpx rgba(45, 90, 74, 0.06);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 32rpx;

  .card-title-group {
    display: flex;
    align-items: center;
  }

  .card-icon {
    width: 56rpx;
    height: 56rpx;
    border-radius: 14rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-right: 16rpx;
    font-size: 28rpx;

    &.reminder-icon {
      background: rgba(224, 123, 57, 0.12);
      &::before { content: "💊"; }
    }

    &.health-icon {
      background: rgba(82, 183, 136, 0.12);
      &::before { content: "❤️"; }
    }
  }

  .card-title {
    font-size: 40rpx;
    font-weight: 700;
    color: $text-primary;
    letter-spacing: 1rpx;
  }

  .badge-count {
    font-size: 30rpx;
    color: $accent;
    font-weight: 600;
    background: rgba(224, 123, 57, 0.1);
    padding: 8rpx 20rpx;
    border-radius: 20rpx;
  }

  .more-link {
    font-size: 30rpx;
    color: $primary;
    font-weight: 500;
    padding: 8rpx 16rpx;
    
    &::after {
      content: " →";
    }
  }
}

// 用药提醒卡片
.reminder-list {
  .reminder-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 28rpx 0;
    border-bottom: 2rpx solid $bg-soft;

    &:last-child {
      border-bottom: none;
      padding-bottom: 0;
    }

    .medicine-info {
      flex: 1;

      .medicine-name {
        display: block;
        font-size: 36rpx;
        font-weight: 600;
        color: $text-primary;
        margin-bottom: 10rpx;
      }

      .medicine-dosage {
        display: block;
        font-size: 28rpx;
        color: $text-muted;
      }
    }

    .check-btn {
      display: flex;
      align-items: center;
      padding: 16rpx 36rpx;
      font-size: 32rpx;
      font-weight: 500;
      color: $primary;
      background: $bg-warm;
      border-radius: 40rpx;
      transition: all 0.3s ease;

      .check-icon::before {
        content: "✓";
        margin-right: 8rpx;
      }

      &.checked {
        color: #FFFFFF;
        background: $success;
      }
    }
  }
}

// 健康数据网格
.health-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 24rpx;

  .health-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 36rpx 20rpx;
    background: $bg-page;
    border-radius: 20rpx;
    border: 2rpx solid $bg-soft;
    transition: all 0.3s ease;

    &:active {
      background: $bg-warm;
      border-color: $primary;
    }

    .health-item-icon {
      width: 72rpx;
      height: 72rpx;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 16rpx;
      font-size: 36rpx;

      &.bp-icon {
        background: rgba(91, 143, 185, 0.15);
        &::before { content: "🩺"; }
      }

      &.sugar-icon {
        background: rgba(224, 123, 57, 0.15);
        &::before { content: "🩸"; }
      }

      &.hr-icon {
        background: rgba(214, 69, 69, 0.12);
        &::before { content: "💗"; }
      }

      &.weight-icon {
        background: rgba(82, 183, 136, 0.15);
        &::before { content: "⚖️"; }
      }
    }

    .health-label {
      font-size: 30rpx;
      color: $text-muted;
      margin-bottom: 12rpx;
    }

    .health-value {
      font-size: 32rpx;
      font-weight: 600;
      color: $text-primary;
    }
  }
}

// 快捷功能
.quick-actions {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20rpx;
  padding: 32rpx;
  margin: 0 16rpx;

  .action-item {
    display: flex;
    flex-direction: column;
    align-items: center;

    .action-icon {
      width: 108rpx;
      height: 108rpx;
      background: $bg-card;
      border-radius: 28rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 48rpx;
      margin-bottom: 16rpx;
      box-shadow: 0 6rpx 20rpx rgba(45, 90, 74, 0.08);
      transition: all 0.3s ease;

      &.story-action {
        background: linear-gradient(135deg, #E8F5E9 0%, #C8E6C9 100%);
        &::before { content: "📖"; }
      }

      &.ai-action {
        background: linear-gradient(135deg, #E3F2FD 0%, #BBDEFB 100%);
        &::before { content: "🤖"; }
      }

      &.medicine-action {
        background: linear-gradient(135deg, #FFF3E0 0%, #FFE0B2 100%);
        &::before { content: "💊"; }
      }

      &.call-action {
        background: linear-gradient(135deg, #FCE4EC 0%, #F8BBD9 100%);
        &::before { content: "📞"; }
      }
    }

    .action-text {
      font-size: 28rpx;
      font-weight: 500;
      color: $text-secondary;
    }
  }
}

// 故事区域
.story-section {
  padding: 0 32rpx 32rpx;

  .section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 28rpx;

    .section-title-group {
      display: flex;
      align-items: center;

      .section-icon {
        width: 52rpx;
        height: 52rpx;
        margin-right: 12rpx;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 32rpx;
        
        &::before { content: "📚"; }
      }
    }

    .section-title {
      font-size: 40rpx;
      font-weight: 700;
      color: $text-primary;
    }
  }

  .story-list {
    .story-card {
      background: $bg-card;
      border-radius: 24rpx;
      padding: 28rpx;
      margin-bottom: 24rpx;
      box-shadow: 0 6rpx 24rpx rgba(45, 90, 74, 0.06);
      display: flex;
      gap: 24rpx;

      .story-image {
        width: 200rpx;
        height: 160rpx;
        border-radius: 16rpx;
        flex-shrink: 0;
        object-fit: cover;
      }

      .story-image-placeholder {
        width: 200rpx;
        height: 160rpx;
        border-radius: 16rpx;
        flex-shrink: 0;
        background: $bg-warm;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 48rpx;
        color: $text-muted;

        &::before { content: "🖼️"; }
      }

      .story-content {
        flex: 1;
        display: flex;
        flex-direction: column;

        .story-title {
          font-size: 34rpx;
          font-weight: 600;
          color: $text-primary;
          margin-bottom: 12rpx;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .story-text {
          font-size: 28rpx;
          color: $text-secondary;
          line-height: 1.6;
          flex: 1;
          overflow: hidden;
          text-overflow: ellipsis;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
        }

        .story-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-top: 16rpx;

          .story-author,
          .story-time {
            font-size: 26rpx;
            color: $text-muted;
          }
        }
      }
    }
  }

  .empty-state {
    text-align: center;
    padding: 80rpx 40rpx;
    background: $bg-card;
    border-radius: 24rpx;
    box-shadow: 0 6rpx 24rpx rgba(45, 90, 74, 0.06);

    .empty-icon {
      margin-bottom: 24rpx;
      font-size: 64rpx;
      
      &::before { content: "📝"; }
    }

    .empty-text {
      display: block;
      font-size: 36rpx;
      font-weight: 600;
      color: $text-primary;
      margin-bottom: 12rpx;
    }

    .empty-hint {
      display: block;
      font-size: 28rpx;
      color: $text-muted;
      margin-bottom: 36rpx;
    }

    .empty-btn {
      display: inline-block;
      padding: 20rpx 56rpx;
      font-size: 32rpx;
      font-weight: 600;
      color: #FFFFFF;
      background: linear-gradient(135deg, $primary 0%, $primary-light 100%);
      border-radius: 40rpx;
      border: none;
      box-shadow: 0 8rpx 24rpx rgba(45, 90, 74, 0.2);
    }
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
