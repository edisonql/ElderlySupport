<template>
  <view class="health-page">
    <!-- 顶部卡片 -->
    <view class="header-card">
      <image class="header-bg" src="/static/header-elderly.jpg" mode="aspectFill"></image>
      <view class="header-overlay"></view>
      <view class="header-content">
        <view class="header-text">
          <text class="header-title">健康管理</text>
          <text class="header-subtitle">关注健康，享受生活</text>
        </view>
        <view class="header-icon">
          <text class="icon-heart-pulse">❤️</text>
        </view>
      </view>
      <view class="header-decoration"></view>
    </view>

    <!-- 快捷功能 -->
    <view class="quick-actions">
      <view class="action-item touchable" @click="showRecordModal(1)">
        <view class="action-icon bp-icon">
          <text class="icon-emoji">🩺</text>
        </view>
        <text class="action-text">测血压</text>
      </view>
      <view class="action-item touchable" @click="showRecordModal(2)">
        <view class="action-icon sugar-icon">
          <text class="icon-emoji">🩸</text>
        </view>
        <text class="action-text">测血糖</text>
      </view>
      <view class="action-item touchable" @click="showRecordModal(3)">
        <view class="action-icon hr-icon">
          <text class="icon-emoji">💗</text>
        </view>
        <text class="action-text">测心率</text>
      </view>
      <view class="action-item touchable" @click="showRecordModal(4)">
        <view class="action-icon temp-icon">
          <text class="icon-emoji">🌡️</text>
        </view>
        <text class="action-text">测体温</text>
      </view>
      <view class="action-item touchable" @click="goToMedicines">
        <view class="action-icon med-icon">
          <text class="icon-emoji">💊</text>
        </view>
        <text class="action-text">用药管理</text>
      </view>
    </view>

    <!-- 今日用药提醒 -->
    <view class="medicine-card card">
      <view class="card-header">
        <view class="card-title-group">
          <view class="card-icon medicine-header-icon">
            <text class="icon-emoji">📋</text>
          </view>
          <text class="card-title">今日用药</text>
        </view>
        <view class="badge-count">{{ todayReminders.length }}种</view>
      </view>
      <view v-if="todayReminders.length > 0" class="medicine-list">
        <view
          v-for="(item, index) in todayReminders"
          :key="index"
          class="medicine-item"
        >
          <view class="medicine-info">
            <text class="medicine-name">{{ item.name }}</text>
            <text class="medicine-dosage">{{ item.dosage }}</text>
          </view>
          <view
            class="check-btn touchable"
            :class="{ checked: item.isTakenToday }"
            @click="toggleMedicine(item)"
          >
            <text v-if="item.isTakenToday" class="check-icon">✓</text>
            <text class="check-text">{{ item.isTakenToday ? '已服用' : '服用' }}</text>
          </view>
        </view>
      </view>
      <view v-else class="empty-medicine">
        <view class="empty-icon">
          <text class="icon-emoji">✨</text>
        </view>
        <text class="empty-text">今日无用药提醒</text>
        <text class="empty-hint">您可以添加用药计划</text>
      </view>
    </view>

    <!-- 最近健康记录 -->
    <view class="records-card card">
      <view class="card-header">
        <view class="card-title-group">
          <view class="card-icon records-header-icon">
            <text class="icon-emoji">📊</text>
          </view>
          <text class="card-title">最近记录</text>
        </view>
        <text class="more-link" @click="goToRecords">查看全部</text>
      </view>
      <view v-if="recentRecords.length > 0" class="record-list">
        <view
          v-for="record in recentRecords"
          :key="record.id"
          class="record-item"
        >
          <view class="record-icon" :class="getRecordIconClass(record.type)">
            <text class="icon-emoji">{{ getRecordIcon(record.type) }}</text>
          </view>
          <view class="record-info">
            <text class="record-type">{{ getRecordType(record.type) }}</text>
            <text class="record-value">{{ formatRecordValue(record) }}</text>
          </view>
          <text class="record-time">{{ formatTime(record.measuredAt) }}</text>
        </view>
      </view>
      <view v-else class="empty-records">
        <view class="empty-icon">
          <text class="icon-emoji">📝</text>
        </view>
        <text class="empty-text">暂无健康记录</text>
        <button class="add-btn touchable" @click="showRecordModal(1)">
          <text class="btn-icon">+</text>
          <text class="btn-text">添加记录</text>
        </button>
      </view>
    </view>

    <!-- 添加记录弹窗 -->
    <view v-if="showModal" class="modal-overlay" @click="closeRecordModal">
      <view class="record-modal" @click.stop>
        <view class="modal-header">
          <text class="modal-title">添加{{ getRecordType(currentType) }}记录</text>
          <view class="modal-close touchable" @click="closeRecordModal">
            <text class="close-icon">×</text>
          </view>
        </view>
        
        <view class="modal-body">
          <template v-if="currentType === 1">
            <view class="input-row">
              <text class="input-label">收缩压</text>
              <view class="input-field-group">
                <input
                  class="modal-input"
                  type="number"
                  v-model="recordForm.systolic"
                  placeholder="请输入"
                />
                <text class="input-unit">mmHg</text>
              </view>
            </view>
            <view class="input-row">
              <text class="input-label">舒张压</text>
              <view class="input-field-group">
                <input
                  class="modal-input"
                  type="number"
                  v-model="recordForm.diastolic"
                  placeholder="请输入"
                />
                <text class="input-unit">mmHg</text>
              </view>
            </view>
          </template>

          <template v-else-if="currentType === 2">
            <view class="input-row">
              <text class="input-label">血糖值</text>
              <view class="input-field-group">
                <input
                  class="modal-input"
                  type="digit"
                  v-model="recordForm.bloodSugar"
                  placeholder="请输入"
                />
                <text class="input-unit">mmol/L</text>
              </view>
            </view>
          </template>

          <template v-else-if="currentType === 3">
            <view class="input-row">
              <text class="input-label">心率</text>
              <view class="input-field-group">
                <input
                  class="modal-input"
                  type="number"
                  v-model="recordForm.heartRate"
                  placeholder="请输入"
                />
                <text class="input-unit">次/分</text>
              </view>
            </view>
          </template>

          <template v-else-if="currentType === 4">
            <view class="input-row">
              <text class="input-label">体温</text>
              <view class="input-field-group">
                <input
                  class="modal-input"
                  type="digit"
                  v-model="recordForm.temperature"
                  placeholder="请输入"
                />
                <text class="input-unit">°C</text>
              </view>
            </view>
          </template>

          <template v-else-if="currentType === 5">
            <view class="input-row">
              <text class="input-label">体重</text>
              <view class="input-field-group">
                <input
                  class="modal-input"
                  type="digit"
                  v-model="recordForm.weight"
                  placeholder="请输入"
                />
                <text class="input-unit">kg</text>
              </view>
            </view>
          </template>
        </view>

        <view class="modal-footer">
          <button class="modal-btn cancel touchable" @click="closeRecordModal">取消</button>
          <button class="modal-btn confirm touchable" @click="submitRecord">确定</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import api from '@/common/api.js';
import { 
  formatRelativeTime, 
  showError, 
  showSuccess,
  optimisticUpdate,
  listOptimistic,
  eventBus,
  EVENTS,
} from '@/common/utils.js';

export default {
  data() {
    return {
      todayReminders: [],
      recentRecords: [],
      currentType: 1,
      showModal: false,
      recordForm: {
        systolic: '',
        diastolic: '',
        bloodSugar: '',
        heartRate: '',
        temperature: '',
        weight: '',
      },
    };
  },

  onShow() {
    this.loadReminders();
    this.loadRecentRecords();
    
    const type = uni.getStorageSync('openHealthModalType');
    if (type) {
      uni.removeStorageSync('openHealthModalType');
      this.$nextTick(() => {
        this.showRecordModal(Number(type));
      });
    }
  },
  
  onLoad() {
    this.setupEventListeners();
  },
  
  onUnload() {
    this.cleanupEventListeners();
  },

  methods: {
    async loadReminders() {
      try {
        const result = await api.health.reminders();
        this.todayReminders = result.data || [];
      } catch (error) {
        console.error('加载用药提醒失败:', error);
      }
    },

    async loadRecentRecords() {
      try {
        const result = await api.health.records.list({ page: 1, limit: 5 });
        this.recentRecords = result.data.list || [];
      } catch (error) {
        console.error('加载健康记录失败:', error);
      }
    },

    async toggleMedicine(item) {
      if (item._toggling) return;
      
      const originalStatus = item.isTakenToday;
      const newStatus = !originalStatus;
      
      try {
        await optimisticUpdate(
          () => api.health.medicineRecords.create({
            medicineId: Number(item.medicineId),
            plannedTime: item.plannedTime,
            actualTime: newStatus ? new Date().toISOString() : null,
            status: newStatus ? 1 : 0,
          }),
          {
            onOptimistic: () => {
              item._toggling = true;
              item.isTakenToday = newStatus;
              
              eventBus.emit(EVENTS.MEDICINE_TAKEN, {
                medicineId: item.id,
                isTaken: newStatus,
              });
            },
            onSuccess: () => {
              item._toggling = false;
            },
            onError: (error) => {
              item.isTakenToday = originalStatus;
              item._toggling = false;
            },
            successMessage: newStatus ? '已标记为已服用' : '已取消标记',
            errorMessage: '操作失败',
          }
        );
      } catch (error) {
        console.error('操作失败:', error);
      }
    },

    showRecordModal(type) {
      this.currentType = type;
      this.recordForm = {
        systolic: '',
        diastolic: '',
        bloodSugar: '',
        heartRate: '',
        temperature: '',
        weight: '',
      };
      this.showModal = true;
    },

    closeRecordModal() {
      this.showModal = false;
    },

    async submitRecord() {
      try {
        const data = {
          type: this.currentType,
          measuredAt: new Date().toISOString(),
        };

        if (this.currentType === 1) {
          if (!this.recordForm.systolic || !this.recordForm.diastolic) {
            showError('请填写完整的血压数据');
            return;
          }
          data.systolic = Number(this.recordForm.systolic);
          data.diastolic = Number(this.recordForm.diastolic);
        } else if (this.currentType === 2) {
          if (!this.recordForm.bloodSugar) {
            showError('请填写血糖值');
            return;
          }
          data.bloodSugar = Number(this.recordForm.bloodSugar);
        } else if (this.currentType === 3) {
          if (!this.recordForm.heartRate) {
            showError('请填写心率');
            return;
          }
          data.heartRate = Number(this.recordForm.heartRate);
        } else if (this.currentType === 4) {
          if (!this.recordForm.temperature) {
            showError('请填写体温');
            return;
          }
          data.temperature = Number(this.recordForm.temperature);
        } else if (this.currentType === 5) {
          if (!this.recordForm.weight) {
            showError('请填写体重');
            return;
          }
          data.weight = Number(this.recordForm.weight);
        }

        const tempRecord = {
          id: `temp_${Date.now()}`,
          ...data,
          measuredAt: new Date().toISOString(),
          _isOptimistic: true,
        };

        await optimisticUpdate(
          () => api.health.records.create(data),
          {
            onOptimistic: () => {
              this.recentRecords = listOptimistic.add(this.recentRecords, tempRecord);
              this.closeRecordModal();
              
              eventBus.emit(EVENTS.HEALTH_RECORD_CREATED, {
                record: tempRecord,
              });
            },
            onSuccess: (result) => {
              this.recentRecords = listOptimistic.confirm(
                this.recentRecords,
                tempRecord.id,
                result.data
              );
              
              eventBus.emit(EVENTS.HEALTH_STATS_UPDATED);
            },
            onError: (error) => {
              this.recentRecords = listOptimistic.rollback(
                this.recentRecords,
                tempRecord.id
              );
            },
            successMessage: '添加成功',
            errorMessage: '添加失败',
          }
        );
      } catch (error) {
        console.error('添加失败:', error);
      }
    },
    
    setupEventListeners() {
      eventBus.on(EVENTS.HEALTH_RECORD_DELETED, this.handleRecordDeleted);
    },
    
    cleanupEventListeners() {
      eventBus.off(EVENTS.HEALTH_RECORD_DELETED, this.handleRecordDeleted);
    },
    
    handleRecordDeleted(data) {
      this.recentRecords = listOptimistic.remove(this.recentRecords, data.recordId);
    },

    getRecordIcon(type) {
      const icons = { 1: '🩺', 2: '🩸', 3: '💗', 4: '🌡️', 5: '⚖️' };
      return icons[type] || '📝';
    },

    getRecordIconClass(type) {
      const classes = { 1: 'bp-record', 2: 'sugar-record', 3: 'hr-record', 4: 'temp-record', 5: 'weight-record' };
      return classes[type] || '';
    },

    getRecordType(type) {
      const types = { 1: '血压', 2: '血糖', 3: '心率', 4: '体温', 5: '体重' };
      return types[type] || '其他';
    },

    formatRecordValue(record) {
      if (record.type === 1) {
        return `${record.systolic}/${record.diastolic} mmHg`;
      } else if (record.type === 2) {
        return `${record.bloodSugar} mmol/L`;
      } else if (record.type === 3) {
        return `${record.heartRate} 次/分`;
      } else if (record.type === 4) {
        return `${record.temperature} °C`;
      } else if (record.type === 5) {
        return `${record.weight} kg`;
      }
      return '--';
    },

    formatTime(time) {
      return formatRelativeTime(time);
    },

    goToMedicines() {
      uni.navigateTo({ url: '/pages/health/medicine' });
    },

    goToRecords() {
      uni.navigateTo({ url: '/pages/health/records' });
    },
  },
};
</script>

<style lang="scss" scoped>
// 主题变量
$primary: #2D5A4A;
$primary-light: #3D7A64;
$accent: #E07B39;
$success: #52B788;

$text-primary: #1A1A1A;
$text-secondary: #4A4A4A;
$text-muted: #6B6B6B;

$bg-page: #FBF8F4;
$bg-card: #FFFFFF;
$bg-warm: #F5EDE4;
$bg-soft: #F0E8DE;

.health-page {
  min-height: 100vh;
  background: $bg-page;
  padding-bottom: 140rpx;
}

// 头部卡片
.header-card {
  background: $primary;
  padding: 60rpx 40rpx 52rpx;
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
    display: flex;
    justify-content: space-between;
    align-items: center;
    position: relative;
    z-index: 2;

    .header-text {
      .header-title {
        display: block;
        font-size: 52rpx;
        font-weight: 700;
        color: #FFFFFF;
        margin-bottom: 12rpx;
        letter-spacing: 2rpx;
      }

      .header-subtitle {
        display: block;
        font-size: 30rpx;
        color: rgba(255, 255, 255, 0.85);
      }
    }

    .header-icon {
      .icon-heart-pulse {
        font-size: 64rpx;
      }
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
      width: 100rpx;
      height: 100rpx;
      background: $bg-card;
      border-radius: 28rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 14rpx;
      box-shadow: 0 6rpx 20rpx rgba(45, 90, 74, 0.08);

      .icon-emoji {
        font-size: 44rpx;
      }

      &.bp-icon { background: linear-gradient(135deg, #E3F2FD 0%, #BBDEFB 100%); }
      &.sugar-icon { background: linear-gradient(135deg, #FFF3E0 0%, #FFE0B2 100%); }
      &.hr-icon { background: linear-gradient(135deg, #FCE4EC 0%, #F8BBD9 100%); }
      &.temp-icon { background: linear-gradient(135deg, #FFE0F0 0%, #FFB8D0 100%); }
      &.med-icon { background: linear-gradient(135deg, #E8F5E9 0%, #C8E6C9 100%); }
    }

    .action-text {
      font-size: 28rpx;
      font-weight: 500;
      color: $text-secondary;
    }
  }
}

// 通用卡片
.card {
  background: $bg-card;
  margin: 0 32rpx 24rpx;
  padding: 32rpx;
  border-radius: 24rpx;
  box-shadow: 0 6rpx 24rpx rgba(45, 90, 74, 0.05);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 28rpx;

  .card-title-group {
    display: flex;
    align-items: center;

    .card-icon {
      width: 52rpx;
      height: 52rpx;
      border-radius: 14rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-right: 16rpx;

      .icon-emoji {
        font-size: 28rpx;
      }

      &.medicine-header-icon {
        background: rgba(224, 123, 57, 0.12);
      }

      &.records-header-icon {
        background: rgba(82, 183, 136, 0.12);
      }
    }

    .card-title {
      font-size: 40rpx;
      font-weight: 700;
      color: $text-primary;
    }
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
    
    &::after {
      content: " →";
    }
  }
}

// 用药列表
.medicine-list {
  .medicine-item {
    display: flex;
    align-items: center;
    padding: 24rpx 0;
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
        margin-bottom: 8rpx;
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
      padding: 14rpx 32rpx;
      font-size: 30rpx;
      font-weight: 500;
      color: $primary;
      background: $bg-warm;
      border-radius: 40rpx;

      .check-icon {
        margin-right: 8rpx;
      }

      &.checked {
        color: #FFFFFF;
        background: $success;
      }
    }
  }
}

// 记录列表
.record-list {
  .record-item {
    display: flex;
    align-items: center;
    padding: 24rpx 0;
    border-bottom: 2rpx solid $bg-soft;

    &:last-child {
      border-bottom: none;
    }

    .record-icon {
      width: 64rpx;
      height: 64rpx;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-right: 20rpx;

      .icon-emoji {
        font-size: 32rpx;
      }

      &.bp-record { background: rgba(91, 143, 185, 0.12); }
      &.sugar-record { background: rgba(224, 123, 57, 0.12); }
      &.hr-record { background: rgba(214, 69, 69, 0.1); }
      &.temp-record { background: rgba(255, 150, 100, 0.15); }
      &.weight-record { background: rgba(82, 183, 136, 0.12); }
    }

    .record-info {
      flex: 1;

      .record-type {
        display: block;
        font-size: 32rpx;
        font-weight: 600;
        color: $text-primary;
        margin-bottom: 6rpx;
      }

      .record-value {
        display: block;
        font-size: 28rpx;
        color: $text-muted;
      }
    }

    .record-time {
      font-size: 26rpx;
      color: #AAAAAA;
    }
  }
}

// 空状态
.empty-medicine,
.empty-records {
  text-align: center;
  padding: 56rpx 20rpx;

  .empty-icon {
    margin-bottom: 20rpx;

    .icon-emoji {
      font-size: 56rpx;
    }
  }

  .empty-text {
    display: block;
    font-size: 34rpx;
    font-weight: 600;
    color: $text-primary;
    margin-bottom: 8rpx;
  }

  .empty-hint {
    display: block;
    font-size: 28rpx;
    color: $text-muted;
  }

  .add-btn {
    display: inline-flex;
    align-items: center;
    margin-top: 28rpx;
    padding: 18rpx 40rpx;
    font-size: 32rpx;
    font-weight: 600;
    color: #FFFFFF;
    background: linear-gradient(135deg, $primary 0%, $primary-light 100%);
    border-radius: 40rpx;
    border: none;
    box-shadow: 0 8rpx 24rpx rgba(45, 90, 74, 0.2);

    .btn-icon {
      margin-right: 8rpx;
      font-size: 36rpx;
    }
  }
}

// 弹窗
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.record-modal {
  width: 620rpx;
  background: $bg-card;
  border-radius: 32rpx;
  overflow: hidden;

  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 36rpx 32rpx;
    background: linear-gradient(135deg, $primary 0%, $primary-light 100%);

    .modal-title {
      font-size: 40rpx;
      font-weight: 700;
      color: #FFFFFF;
    }

    .modal-close {
      width: 56rpx;
      height: 56rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(255, 255, 255, 0.2);
      border-radius: 50%;

      .close-icon {
        font-size: 40rpx;
        color: #FFFFFF;
        line-height: 1;
      }
    }
  }

  .modal-body {
    padding: 40rpx 32rpx;

    .input-row {
      margin-bottom: 32rpx;

      &:last-child {
        margin-bottom: 0;
      }

      .input-label {
        display: block;
        font-size: 32rpx;
        font-weight: 600;
        color: $text-primary;
        margin-bottom: 16rpx;
      }

      .input-field-group {
        display: flex;
        align-items: center;
        background: $bg-warm;
        border-radius: 16rpx;
        padding: 0 24rpx;
        border: 2rpx solid transparent;

        &:focus-within {
          border-color: $primary;
          background: #FFFFFF;
        }

        .modal-input {
          flex: 1;
          height: 88rpx;
          font-size: 36rpx;
          color: $text-primary;
        }

        .input-unit {
          font-size: 28rpx;
          color: $text-muted;
          margin-left: 16rpx;
        }
      }
    }
  }

  .modal-footer {
    display: flex;
    gap: 24rpx;
    padding: 24rpx 32rpx 40rpx;

    .modal-btn {
      flex: 1;
      height: 92rpx;
      line-height: 92rpx;
      font-size: 36rpx;
      font-weight: 600;
      border-radius: 24rpx;
      border: none;

      &.cancel {
        color: $text-secondary;
        background: $bg-warm;
      }

      &.confirm {
        color: #FFFFFF;
        background: linear-gradient(135deg, $primary 0%, $primary-light 100%);
        box-shadow: 0 8rpx 24rpx rgba(45, 90, 74, 0.2);
      }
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
