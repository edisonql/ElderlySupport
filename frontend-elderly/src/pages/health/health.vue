<template>
  <view class="health-page">
    <!-- 顶部卡片 -->
    <view class="header-card">
      <text class="header-title">健康管理</text>
      <text class="header-subtitle">关注健康，享受生活</text>
    </view>

    <!-- 快捷功能 -->
    <view class="quick-actions">
      <view class="action-item" @click="showRecordModal(1)">
        <view class="action-icon">🩺</view>
        <text class="action-text">测血压</text>
      </view>
      <view class="action-item" @click="showRecordModal(2)">
        <view class="action-icon">🩸</view>
        <text class="action-text">测血糖</text>
      </view>
      <view class="action-item" @click="showRecordModal(3)">
        <view class="action-icon">💗</view>
        <text class="action-text">测心率</text>
      </view>
      <view class="action-item" @click="goToMedicines">
        <view class="action-icon">💊</view>
        <text class="action-text">用药管理</text>
      </view>
    </view>

    <!-- 今日用药提醒 -->
    <view class="medicine-card">
      <view class="card-header">
        <text class="card-title">📋 今日用药</text>
        <text class="card-count">{{ todayReminders.length }}种</text>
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
            class="check-btn"
            :class="{ checked: item.isTakenToday }"
            @click="toggleMedicine(item)"
          >
            {{ item.isTakenToday ? '✓' : '服用' }}
          </view>
        </view>
      </view>
      <view v-else class="empty-medicine">
        <text class="empty-text">今日无用药提醒</text>
      </view>
    </view>

    <!-- 最近健康记录 -->
    <view class="records-card">
      <view class="card-header">
        <text class="card-title">📊 最近记录</text>
        <text class="more" @click="goToRecords">查看全部 ></text>
      </view>
      <view v-if="recentRecords.length > 0" class="record-list">
        <view
          v-for="record in recentRecords"
          :key="record.id"
          class="record-item"
        >
          <view class="record-icon">{{ getRecordIcon(record.type) }}</view>
          <view class="record-info">
            <text class="record-type">{{ getRecordType(record.type) }}</text>
            <text class="record-value">{{ formatRecordValue(record) }}</text>
          </view>
          <text class="record-time">{{ formatTime(record.measuredAt) }}</text>
        </view>
      </view>
      <view v-else class="empty-records">
        <text class="empty-text">暂无健康记录</text>
        <button class="add-btn" @click="showRecordModal(1)">添加记录</button>
      </view>
    </view>

    <!-- 添加记录弹窗 -->
    <view v-if="showModal" class="modal-overlay" @click="closeRecordModal">
      <view class="record-modal" @click.stop>
        <text class="modal-title">添加{{ getRecordType(currentType) }}记录</text>
        
        <view class="input-group">
          <template v-if="currentType === 1">
            <view class="input-row">
              <text class="input-label">收缩压</text>
              <input
                class="input"
                type="number"
                v-model="recordForm.systolic"
                placeholder="请输入"
              />
              <text class="input-unit">mmHg</text>
            </view>
            <view class="input-row">
              <text class="input-label">舒张压</text>
              <input
                class="input"
                type="number"
                v-model="recordForm.diastolic"
                placeholder="请输入"
              />
              <text class="input-unit">mmHg</text>
            </view>
          </template>

          <template v-else-if="currentType === 2">
            <view class="input-row">
              <text class="input-label">血糖值</text>
              <input
                class="input"
                type="digit"
                v-model="recordForm.bloodSugar"
                placeholder="请输入"
              />
              <text class="input-unit">mmol/L</text>
            </view>
          </template>

          <template v-else-if="currentType === 3">
            <view class="input-row">
              <text class="input-label">心率</text>
              <input
                class="input"
                type="number"
                v-model="recordForm.heartRate"
                placeholder="请输入"
              />
              <text class="input-unit">次/分</text>
            </view>
          </template>

          <template v-else-if="currentType === 5">
            <view class="input-row">
              <text class="input-label">体重</text>
              <input
                class="input"
                type="digit"
                v-model="recordForm.weight"
                placeholder="请输入"
              />
              <text class="input-unit">kg</text>
            </view>
          </template>
        </view>

        <view class="modal-actions">
          <button class="modal-btn cancel" @click="closeRecordModal">取消</button>
          <button class="modal-btn confirm" @click="submitRecord">确定</button>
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
        weight: '',
      },
    };
  },

  onShow() {
    this.loadReminders();
    this.loadRecentRecords();
  },
  
  onLoad() {
    this.setupEventListeners();
  },
  
  onUnload() {
    this.cleanupEventListeners();
  },

  methods: {
    // 加载用药提醒
    async loadReminders() {
      try {
        const result = await api.health.reminders();
        this.todayReminders = result.data || [];
      } catch (error) {
        console.error('加载用药提醒失败:', error);
      }
    },

    // 加载最近记录
    async loadRecentRecords() {
      try {
        const result = await api.health.records.list({ page: 1, limit: 5 });
        this.recentRecords = result.data.list || [];
      } catch (error) {
        console.error('加载健康记录失败:', error);
      }
    },

    // 切换用药状态（乐观更新）
    async toggleMedicine(item) {
      if (item._toggling) return;
      
      const originalStatus = item.isTakenToday;
      const newStatus = !originalStatus;
      
      try {
        await optimisticUpdate(
          () => api.health.medicineRecords.create({
            medicineId: item.id,
            takenAt: new Date().toISOString(),
            status: newStatus ? 1 : 0,
          }),
          {
            onOptimistic: () => {
              item._toggling = true;
              item.isTakenToday = newStatus;
              
              // 发送事件
              eventBus.emit(EVENTS.MEDICINE_TAKEN, {
                medicineId: item.id,
                isTaken: newStatus,
              });
            },
            onSuccess: () => {
              item._toggling = false;
            },
            onError: (error) => {
              // 回滚状态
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

    // 显示添加记录弹窗
    showRecordModal(type) {
      this.currentType = type;
      this.recordForm = {
        systolic: '',
        diastolic: '',
        bloodSugar: '',
        heartRate: '',
        weight: '',
      };
      this.showModal = true;
    },

    // 关闭弹窗
    closeRecordModal() {
      this.showModal = false;
    },

    // 提交记录（乐观更新）
    async submitRecord() {
      try {
        const data = {
          type: this.currentType,
          measuredAt: new Date().toISOString(),
        };

        // 验证并准备数据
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
        } else if (this.currentType === 5) {
          if (!this.recordForm.weight) {
            showError('请填写体重');
            return;
          }
          data.weight = Number(this.recordForm.weight);
        }

        // 创建临时记录用于乐观更新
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
              // 立即添加到列表顶部
              this.recentRecords = listOptimistic.add(this.recentRecords, tempRecord);
              
              // 关闭弹窗
              this.closeRecordModal();
              
              // 发送事件
              eventBus.emit(EVENTS.HEALTH_RECORD_CREATED, {
                record: tempRecord,
              });
            },
            onSuccess: (result) => {
              // 用真实数据替换临时数据
              this.recentRecords = listOptimistic.confirm(
                this.recentRecords,
                tempRecord.id,
                result.data
              );
              
              // 重新加载统计数据
              eventBus.emit(EVENTS.HEALTH_STATS_UPDATED);
            },
            onError: (error) => {
              // 移除临时记录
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
    
    // 设置事件监听
    setupEventListeners() {
      eventBus.on(EVENTS.HEALTH_RECORD_DELETED, this.handleRecordDeleted);
    },
    
    // 清理事件监听
    cleanupEventListeners() {
      eventBus.off(EVENTS.HEALTH_RECORD_DELETED, this.handleRecordDeleted);
    },
    
    // 处理记录删除事件
    handleRecordDeleted(data) {
      this.recentRecords = listOptimistic.remove(this.recentRecords, data.recordId);
    },

    // 获取记录图标
    getRecordIcon(type) {
      const icons = { 1: '🩺', 2: '🩸', 3: '💗', 4: '🌡️', 5: '⚖️' };
      return icons[type] || '📝';
    },

    // 获取记录类型名称
    getRecordType(type) {
      const types = { 1: '血压', 2: '血糖', 3: '心率', 4: '体温', 5: '体重' };
      return types[type] || '其他';
    },

    // 格式化记录值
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

    // 格式化时间
    formatTime(time) {
      return formatRelativeTime(time);
    },

    // 导航
    goToMedicines() {
      uni.navigateTo({
        url: '/pages/health/medicines',
      });
    },

    goToRecords() {
      uni.navigateTo({
        url: '/pages/health/records',
      });
    },
  },
};
</script>

<style lang="scss" scoped>
.health-page {
  min-height: 100vh;
  background: #F7F8FA;
  padding-bottom: 120rpx;
}

.header-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 60rpx 40rpx;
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

.medicine-card,
.records-card {
  background: #FFFFFF;
  margin: 0 32rpx 24rpx;
  padding: 32rpx;
  border-radius: 16rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24rpx;

  .card-title {
    font-size: 40rpx;
    font-weight: 600;
    color: #333333;
  }

  .card-count {
    font-size: 32rpx;
    color: #FF6B6B;
    font-weight: 500;
  }

  .more {
    font-size: 28rpx;
    color: #999999;
  }
}

.medicine-list,
.record-list {
  .medicine-item,
  .record-item {
    display: flex;
    align-items: center;
    padding: 24rpx 0;
    border-bottom: 1rpx solid #F2F3F5;

    &:last-child {
      border-bottom: none;
    }
  }

  .medicine-item {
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

  .record-item {
    .record-icon {
      width: 64rpx;
      height: 64rpx;
      font-size: 40rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #F7F8FA;
      border-radius: 50%;
      margin-right: 24rpx;
    }

    .record-info {
      flex: 1;

      .record-type {
        display: block;
        font-size: 32rpx;
        color: #333333;
        margin-bottom: 8rpx;
      }

      .record-value {
        display: block;
        font-size: 28rpx;
        color: #999999;
      }
    }

    .record-time {
      font-size: 24rpx;
      color: #CCCCCC;
    }
  }
}

.empty-medicine,
.empty-records {
  text-align: center;
  padding: 60rpx 0;

  .empty-text {
    display: block;
    font-size: 32rpx;
    color: #999999;
    margin-bottom: 32rpx;
  }

  .add-btn {
    padding: 16rpx 48rpx;
    font-size: 32rpx;
    color: #1989FA;
    background: #E6F2FF;
    border-radius: 40rpx;
    border: none;
  }
}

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
  width: 600rpx;
  background: #FFFFFF;
  border-radius: 24rpx;
  padding: 48rpx 40rpx;

  .modal-title {
    display: block;
    font-size: 40rpx;
    font-weight: 600;
    color: #333333;
    text-align: center;
    margin-bottom: 48rpx;
  }

  .input-group {
    margin-bottom: 48rpx;

    .input-row {
      display: flex;
      align-items: center;
      margin-bottom: 32rpx;

      &:last-child {
        margin-bottom: 0;
      }

      .input-label {
        width: 140rpx;
        font-size: 32rpx;
        color: #666666;
      }

      .input {
        flex: 1;
        height: 72rpx;
        padding: 0 24rpx;
        font-size: 36rpx;
        background: #F7F8FA;
        border-radius: 12rpx;
      }

      .input-unit {
        width: 120rpx;
        text-align: right;
        font-size: 28rpx;
        color: #999999;
      }
    }
  }

  .modal-actions {
    display: flex;
    gap: 24rpx;

    .modal-btn {
      flex: 1;
      height: 80rpx;
      line-height: 80rpx;
      font-size: 36rpx;
      border-radius: 40rpx;
      border: none;

      &.cancel {
        color: #666666;
        background: #F7F8FA;
      }

      &.confirm {
        color: #FFFFFF;
        background: #1989FA;
      }
    }
  }
}
</style>


