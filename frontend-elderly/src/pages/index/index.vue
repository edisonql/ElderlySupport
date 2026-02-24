<template>
  <view class="home-page">
    <!-- 顶部问候 -->
    <view class="header">
      <view class="greeting">
        <text class="time">{{ greeting }}</text>
        <text class="name">{{ userName }}，祝您健康快乐！</text>
      </view>
      <view class="weather">
        <text class="weather-text">☀️ {{ weather }}</text>
      </view>
    </view>

    <!-- 用药提醒卡片 -->
    <view v-if="todayReminders.length > 0" class="reminder-card">
      <view class="card-header">
        <text class="card-title">📋 今日用药提醒</text>
        <text class="remind-count">{{ todayReminders.length }}种</text>
      </view>
      <view class="reminder-list">
        <view
          v-for="(item, index) in todayReminders"
          :key="index"
          class="reminder-item"
        >
          <view class="medicine-info">
            <text class="medicine-name">{{ item.name }}</text>
            <text class="medicine-dosage">{{ item.dosage }}</text>
          </view>
          <view 
            class="check-btn"
            :class="{ checked: item.isTakenToday }"
            @click="toggleMedicine(item)"
          >
            {{ item.isTakenToday ? '✓ 已服用' : '服用' }}
          </view>
        </view>
      </view>
    </view>

    <!-- 健康数据卡片 -->
    <view class="health-card">
      <view class="card-header">
        <text class="card-title">💓 健康数据</text>
        <text class="more" @click="goToHealth">查看详情 ></text>
      </view>
      <view class="health-grid">
        <view class="health-item" @click="addHealthRecord(1)">
          <text class="health-icon">🩺</text>
          <text class="health-label">血压</text>
          <text class="health-value">{{ healthData.bloodPressure || '--' }}</text>
        </view>
        <view class="health-item" @click="addHealthRecord(2)">
          <text class="health-icon">🩸</text>
          <text class="health-label">血糖</text>
          <text class="health-value">{{ healthData.bloodSugar || '--' }}</text>
        </view>
        <view class="health-item" @click="addHealthRecord(3)">
          <text class="health-icon">💗</text>
          <text class="health-label">心率</text>
          <text class="health-value">{{ healthData.heartRate || '--' }}</text>
        </view>
        <view class="health-item" @click="addHealthRecord(5)">
          <text class="health-icon">⚖️</text>
          <text class="health-label">体重</text>
          <text class="health-value">{{ healthData.weight || '--' }}</text>
        </view>
      </view>
    </view>

    <!-- 快捷功能 -->
    <view class="quick-actions">
      <view class="action-item" @click="goToStory">
        <view class="action-icon">📖</view>
        <text class="action-text">记录故事</text>
      </view>
      <view class="action-item" @click="goToAI">
        <view class="action-icon">🤖</view>
        <text class="action-text">AI陪伴</text>
      </view>
      <view class="action-item" @click="goToHealth">
        <view class="action-icon">💊</view>
        <text class="action-text">用药管理</text>
      </view>
      <view class="action-item" @click="callFamily">
        <view class="action-icon">📞</view>
        <text class="action-text">呼叫家人</text>
      </view>
    </view>

    <!-- 最新故事 -->
    <view class="story-section">
      <view class="section-header">
        <text class="section-title">📚 最新故事</text>
        <text class="more" @click="goToStoryList">更多 ></text>
      </view>
      <view v-if="stories.length > 0" class="story-list">
        <view
          v-for="story in stories"
          :key="story.id"
          class="story-card"
          @click="goToStoryDetail(story.id)"
        >
          <image
            v-if="story.images && story.images.length > 0"
            class="story-image"
            :src="story.images[0]"
            mode="aspectFill"
          ></image>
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
        <text class="empty-text">还没有故事，快去记录吧~</text>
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
    // 初始化页面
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

    // 更新问候语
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

    // 加载用药提醒
    async loadReminders() {
      try {
        const result = await api.health.reminders();
        this.todayReminders = result.data || [];
      } catch (error) {
        console.error('加载用药提醒失败:', error);
      }
    },

    // 加载健康数据
    async loadHealthData() {
      try {
        const result = await api.health.stats(7);
        const stats = result.data;
        
        // 获取最新的数据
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

    // 加载最新故事
    async loadStories() {
      try {
        const result = await api.story.list({ page: 1, limit: 3 });
        this.stories = result.data.list || [];
      } catch (error) {
        console.error('加载故事失败:', error);
      }
    },

    // 切换用药状态
    async toggleMedicine(item) {
      try {
        await api.health.medicineRecords.create({
          medicineId: item.id,
          takenAt: new Date().toISOString(),
          isTaken: !item.isTakenToday,
        });
        
        item.isTakenToday = !item.isTakenToday;
        showSuccess(item.isTakenToday ? '已标记为已服用' : '已取消标记');
      } catch (error) {
        console.error('操作失败:', error);
      }
    },

    // 添加健康记录
    addHealthRecord(type) {
      uni.navigateTo({
        url: `/pages/health/health?type=${type}`,
      });
    },

    // 格式化时间
    formatTime(time) {
      return formatRelativeTime(time);
    },

    // 导航方法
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
      uni.switchTab({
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

    // 呼叫家人
    callFamily() {
      uni.showModal({
        title: '呼叫家人',
        content: '是否拨打紧急联系人电话？',
        success: (res) => {
          if (res.confirm) {
            // TODO: 实现呼叫家人功能
            uni.makePhoneCall({
              phoneNumber: '10086', // 替换为实际家人电话
            });
          }
        },
      });
    },
  },
};
</script>

<style lang="scss" scoped>
.home-page {
  min-height: 100vh;
  background: #F7F8FA;
  padding-bottom: 120rpx;
}

.header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 60rpx 40rpx 40rpx;
  color: #FFFFFF;

  .greeting {
    margin-bottom: 16rpx;

    .time {
      display: block;
      font-size: 40rpx;
      font-weight: 500;
      margin-bottom: 12rpx;
    }

    .name {
      display: block;
      font-size: 32rpx;
      opacity: 0.9;
    }
  }

  .weather {
    .weather-text {
      font-size: 28rpx;
      opacity: 0.8;
    }
  }
}

.reminder-card,
.health-card {
  margin: 32rpx;
  padding: 32rpx;
  background: #FFFFFF;
  border-radius: 24rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 32rpx;

  .card-title {
    font-size: 40rpx;
    font-weight: 600;
    color: #333333;
  }

  .remind-count {
    font-size: 32rpx;
    color: #FF6B6B;
    font-weight: 500;
  }

  .more {
    font-size: 28rpx;
    color: #999999;
  }
}

.reminder-list {
  .reminder-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 24rpx 0;
    border-bottom: 1rpx solid #F2F3F5;

    &:last-child {
      border-bottom: none;
    }

    .medicine-info {
      flex: 1;

      .medicine-name {
        display: block;
        font-size: 36rpx;
        color: #333333;
        margin-bottom: 8rpx;
      }

      .medicine-dosage {
        display: block;
        font-size: 28rpx;
        color: #999999;
      }
    }

    .check-btn {
      padding: 12rpx 32rpx;
      font-size: 32rpx;
      color: #1989FA;
      background: #E6F2FF;
      border-radius: 40rpx;

      &.checked {
        color: #07C160;
        background: #E8F7ED;
      }
    }
  }
}

.health-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 24rpx;

  .health-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 32rpx 16rpx;
    background: #F7F8FA;
    border-radius: 16rpx;

    .health-icon {
      font-size: 64rpx;
      margin-bottom: 16rpx;
    }

    .health-label {
      font-size: 28rpx;
      color: #999999;
      margin-bottom: 12rpx;
    }

    .health-value {
      font-size: 32rpx;
      font-weight: 500;
      color: #333333;
    }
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

.story-section {
  padding: 0 32rpx;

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

  .story-list {
    .story-card {
      background: #FFFFFF;
      border-radius: 16rpx;
      padding: 24rpx;
      margin-bottom: 24rpx;
      box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);

      .story-image {
        width: 100%;
        height: 320rpx;
        border-radius: 12rpx;
        margin-bottom: 16rpx;
      }

      .story-content {
        .story-title {
          display: block;
          font-size: 36rpx;
          font-weight: 500;
          color: #333333;
          margin-bottom: 12rpx;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .story-text {
          display: block;
          font-size: 32rpx;
          color: #666666;
          line-height: 1.6;
          margin-bottom: 16rpx;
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

          .story-author,
          .story-time {
            font-size: 28rpx;
            color: #999999;
          }
        }
      }
    }
  }

  .empty-state {
    text-align: center;
    padding: 80rpx 0;

    .empty-text {
      font-size: 32rpx;
      color: #999999;
    }
  }
}
</style>
