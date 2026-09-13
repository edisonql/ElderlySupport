<template>
  <view class="medicine-page">
    <!-- 药品列表 -->
    <view v-if="!showForm" class="medicine-list">
      <view class="list-header">
        <text class="list-title">我的药品</text>
        <button class="add-btn touchable" @click="openAddForm">
          <text class="add-icon">+</text>
          <text>添加药品</text>
        </button>
      </view>

      <view v-if="medicines.length === 0" class="empty-state">
        <view class="empty-icon">💊</view>
        <text class="empty-text">暂无药品</text>
        <text class="empty-hint">点击上方按钮添加您的常用药品</text>
      </view>

      <view v-for="item in medicines" :key="item.id" class="medicine-card">
        <view class="card-top">
          <view class="card-info">
            <text class="medicine-name">{{ item.name }}</text>
            <text class="medicine-dosage">{{ item.dosage }}</text>
          </view>
          <view class="card-actions">
            <text class="action-btn edit-btn touchable" @click="openEditForm(item)">编辑</text>
            <text class="action-btn delete-btn touchable" @click="confirmDelete(item)">删除</text>
          </view>
        </view>
        <view class="card-details">
          <view v-if="item.frequency" class="detail-row">
            <text class="detail-label">频率</text>
            <text class="detail-value">{{ item.frequency }}</text>
          </view>
          <view v-if="item.usage" class="detail-row">
            <text class="detail-label">用法</text>
            <text class="detail-value">{{ item.usage }}</text>
          </view>
          <view v-if="item.reminderTimes && item.reminderTimes.length" class="detail-row">
            <text class="detail-label">提醒时间</text>
            <text class="detail-value">{{ item.reminderTimes.join('、') }}</text>
          </view>
          <view v-if="item.note" class="detail-row">
            <text class="detail-label">备注</text>
            <text class="detail-value">{{ item.note }}</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 添加/编辑药品表单 -->
    <view v-if="showForm" class="medicine-form">
      <view class="form-header">
        <text class="form-title">{{ isEditing ? '编辑药品' : '添加药品' }}</text>
      </view>

      <view class="form-body">
        <view class="form-row">
          <text class="form-label required">药品名称</text>
          <input class="form-input" v-model="form.name" placeholder="请输入药品名称" />
        </view>

        <view class="form-row">
          <text class="form-label">用量</text>
          <input class="form-input" v-model="form.dosage" placeholder="如：每次1片" />
        </view>

        <view class="form-row">
          <text class="form-label">频率</text>
          <input class="form-input" v-model="form.frequency" placeholder="如：每日3次" />
        </view>

        <view class="form-row">
          <text class="form-label">用法</text>
          <input class="form-input" v-model="form.usage" placeholder="如：饭后服用" />
        </view>

        <view class="form-row">
          <text class="form-label">提醒时间</text>
          <view class="time-input-group">
            <view v-for="(time, idx) in form.reminderTimes" :key="idx" class="time-input-row">
              <picker mode="time" :value="time" @change="(e) => onTimeChange(idx, e)">
                <view class="time-picker">
                  <text>{{ time }}</text>
                </view>
              </picker>
              <text v-if="form.reminderTimes.length > 1" class="remove-time touchable" @click="removeTime(idx)">×</text>
            </view>
            <text v-if="form.reminderTimes.length < 6" class="add-time-btn touchable" @click="addTime">+ 添加提醒时间</text>
          </view>
        </view>

        <view class="form-row">
          <text class="form-label">开始日期</text>
          <picker mode="date" :value="form.startDate" @change="(e) => form.startDate = e.detail.value">
            <view class="date-picker">
              <text>{{ form.startDate || '请选择' }}</text>
            </view>
          </picker>
        </view>

        <view class="form-row">
          <text class="form-label">结束日期</text>
          <picker mode="date" :value="form.endDate" @change="(e) => form.endDate = e.detail.value">
            <view class="date-picker">
              <text>{{ form.endDate || '请选择（可选）' }}</text>
            </view>
          </picker>
        </view>

        <view class="form-row">
          <text class="form-label">备注</text>
          <textarea class="form-textarea" v-model="form.note" placeholder="备注信息（可选）" />
        </view>
      </view>

      <view class="form-footer">
        <button class="form-btn cancel touchable" @click="cancelForm">取消</button>
        <button class="form-btn submit touchable" @click="submitForm" :disabled="submitting">
          {{ submitting ? '保存中...' : '保存' }}
        </button>
      </view>
    </view>

    <!-- 删除确认弹窗 -->
    <view v-if="showDeleteConfirm" class="modal-overlay" @click="showDeleteConfirm = false">
      <view class="confirm-modal" @click.stop>
        <text class="confirm-title">确认删除</text>
        <text class="confirm-text">确定要删除「{{ deleteTarget?.name }}」吗？</text>
        <view class="confirm-actions">
          <button class="confirm-btn cancel touchable" @click="showDeleteConfirm = false">取消</button>
          <button class="confirm-btn danger touchable" @click="doDelete">删除</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import api from '@/common/api.js';
import { showError, showSuccess, eventBus, EVENTS } from '@/common/utils.js';

function getToday() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default {
  data() {
    return {
      medicines: [],
      showForm: false,
      isEditing: false,
      editingId: null,
      submitting: false,
      showDeleteConfirm: false,
      deleteTarget: null,
      form: {
        name: '',
        dosage: '',
        frequency: '',
        usage: '',
        reminderTimes: ['08:00'],
        startDate: getToday(),
        endDate: '',
        note: '',
      },
    };
  },

  onShow() {
    this.loadMedicines();
  },

  methods: {
    async loadMedicines() {
      try {
        const res = await api.health.medicines.list();
        this.medicines = res.data || [];
      } catch (error) {
        showError('获取药品列表失败');
      }
    },

    openAddForm() {
      this.isEditing = false;
      this.editingId = null;
      this.form = {
        name: '',
        dosage: '',
        frequency: '',
        usage: '',
        reminderTimes: ['08:00'],
        startDate: getToday(),
        endDate: '',
        note: '',
      };
      this.showForm = true;
    },

    openEditForm(item) {
      this.isEditing = true;
      this.editingId = item.id;
      this.form = {
        name: item.name || '',
        dosage: item.dosage || '',
        frequency: item.frequency || '',
        usage: item.usage || '',
        reminderTimes: item.reminderTimes && item.reminderTimes.length ? [...item.reminderTimes] : ['08:00'],
        startDate: item.startDate ? item.startDate.slice(0, 10) : getToday(),
        endDate: item.endDate ? item.endDate.slice(0, 10) : '',
        note: item.note || '',
      };
      this.showForm = true;
    },

    cancelForm() {
      this.showForm = false;
    },

    addTime() {
      this.form.reminderTimes.push('12:00');
    },

    removeTime(idx) {
      this.form.reminderTimes.splice(idx, 1);
    },

    onTimeChange(idx, e) {
      this.form.reminderTimes[idx] = e.detail.value;
      this.$forceUpdate();
    },

    async submitForm() {
      if (!this.form.name.trim()) {
        showError('请输入药品名称');
        return;
      }

      this.submitting = true;
      try {
        const data = {
          name: this.form.name.trim(),
          dosage: this.form.dosage,
          frequency: this.form.frequency,
          usage: this.form.usage,
          reminderTimes: this.form.reminderTimes,
          startDate: this.form.startDate,
          endDate: this.form.endDate || undefined,
          note: this.form.note,
        };

        if (this.isEditing) {
          await api.health.medicines.update(this.editingId, data);
          showSuccess('更新成功');
        } else {
          await api.health.medicines.create(data);
          showSuccess('添加成功');
        }

        eventBus.emit(EVENTS.MEDICINE_ADDED);
        this.showForm = false;
        this.loadMedicines();
      } catch (error) {
        showError(this.isEditing ? '更新失败' : '添加失败');
      } finally {
        this.submitting = false;
      }
    },

    confirmDelete(item) {
      this.deleteTarget = item;
      this.showDeleteConfirm = true;
    },

    async doDelete() {
      if (!this.deleteTarget) return;
      try {
        await api.health.medicines.delete(this.deleteTarget.id);
        showSuccess('删除成功');
        eventBus.emit(EVENTS.MEDICINE_DELETED, { medicineId: this.deleteTarget.id });
        this.showDeleteConfirm = false;
        this.deleteTarget = null;
        this.loadMedicines();
      } catch (error) {
        showError('删除失败');
      }
    },
  },
};
</script>

<style lang="scss" scoped>
$primary: #2D5A4A;
$primary-light: #3D7A64;
$accent: #E07B39;
$danger: #E74C3C;
$text-primary: #1A1A1A;
$text-secondary: #4A4A4A;
$text-muted: #999;
$bg-page: #FBF8F4;
$bg-card: #FFFFFF;

.medicine-page {
  min-height: 100vh;
  background: $bg-page;
  padding: 32rpx;
}

.list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 32rpx;

  .list-title {
    font-size: 40rpx;
    font-weight: bold;
    color: $text-primary;
  }

  .add-btn {
    display: flex;
    align-items: center;
    background: $primary;
    color: #fff;
    font-size: 28rpx;
    height: 64rpx;
    line-height: 64rpx;
    border-radius: 32rpx;
    padding: 0 28rpx;

    .add-icon {
      font-size: 32rpx;
      margin-right: 8rpx;
      font-weight: bold;
    }

    &::after { border: none; }
  }
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 100rpx 0;

  .empty-icon { font-size: 80rpx; margin-bottom: 20rpx; }
  .empty-text { font-size: 32rpx; color: $text-muted; margin-bottom: 12rpx; }
  .empty-hint { font-size: 28rpx; color: $text-muted; }
}

.medicine-card {
  background: $bg-card;
  border-radius: 20rpx;
  padding: 32rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.04);

  .card-top {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 24rpx;

    .card-info {
      flex: 1;

      .medicine-name {
        font-size: 36rpx;
        font-weight: bold;
        color: $text-primary;
        display: block;
        margin-bottom: 8rpx;
      }

      .medicine-dosage {
        font-size: 28rpx;
        color: $text-secondary;
      }
    }

    .card-actions {
      display: flex;
      gap: 16rpx;

      .action-btn {
        font-size: 26rpx;
        padding: 8rpx 20rpx;
        border-radius: 8rpx;
      }

      .edit-btn {
        color: $primary;
        background: rgba(45, 90, 74, 0.1);
      }

      .delete-btn {
        color: $danger;
        background: rgba(231, 76, 60, 0.1);
      }
    }
  }

  .card-details {
    .detail-row {
      display: flex;
      margin-bottom: 12rpx;
      font-size: 28rpx;

      .detail-label {
        color: $text-muted;
        width: 120rpx;
        flex-shrink: 0;
      }

      .detail-value {
        color: $text-secondary;
        flex: 1;
      }
    }
  }
}

.medicine-form {
  .form-header {
    margin-bottom: 32rpx;

    .form-title {
      font-size: 40rpx;
      font-weight: bold;
      color: $text-primary;
    }
  }

  .form-body {
    background: $bg-card;
    border-radius: 20rpx;
    padding: 32rpx;
    margin-bottom: 32rpx;

    .form-row {
      margin-bottom: 28rpx;

      .form-label {
        display: block;
        font-size: 28rpx;
        color: $text-secondary;
        margin-bottom: 12rpx;

        &.required::before {
          content: '*';
          color: $danger;
          margin-right: 4rpx;
        }
      }

      .form-input {
        height: 80rpx;
        background: #F5F5F5;
        border-radius: 12rpx;
        padding: 0 24rpx;
        font-size: 30rpx;
        color: $text-primary;
      }

      .form-textarea {
        width: 100%;
        min-height: 120rpx;
        background: #F5F5F5;
        border-radius: 12rpx;
        padding: 20rpx 24rpx;
        font-size: 30rpx;
        color: $text-primary;
        box-sizing: border-box;
      }

      .time-input-group {
        .time-input-row {
          display: flex;
          align-items: center;
          margin-bottom: 16rpx;

          .time-picker {
            height: 80rpx;
            background: #F5F5F5;
            border-radius: 12rpx;
            padding: 0 24rpx;
            display: flex;
            align-items: center;
            font-size: 30rpx;
            color: $text-primary;
            min-width: 200rpx;
          }

          .remove-time {
            margin-left: 16rpx;
            width: 44rpx;
            height: 44rpx;
            background: rgba(231, 76, 60, 0.1);
            color: $danger;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 36rpx;
            font-weight: bold;
          }
        }

        .add-time-btn {
          font-size: 28rpx;
          color: $primary;
          padding: 12rpx 0;
          display: inline-block;
        }
      }

      .date-picker {
        height: 80rpx;
        background: #F5F5F5;
        border-radius: 12rpx;
        padding: 0 24rpx;
        display: flex;
        align-items: center;
        font-size: 30rpx;
        color: $text-primary;
      }
    }
  }

  .form-footer {
    display: flex;
    gap: 24rpx;

    .form-btn {
      flex: 1;
      height: 88rpx;
      border-radius: 44rpx;
      font-size: 32rpx;
      font-weight: bold;
      display: flex;
      align-items: center;
      justify-content: center;

      &::after { border: none; }

      &.cancel {
        background: #F0F0F0;
        color: $text-secondary;
      }

      &.submit {
        background: $primary;
        color: #fff;

        &[disabled] {
          opacity: 0.6;
        }
      }
    }
  }
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 999;
  display: flex;
  align-items: center;
  justify-content: center;

  .confirm-modal {
    background: #fff;
    border-radius: 24rpx;
    padding: 48rpx 40rpx;
    width: 580rpx;
    text-align: center;

    .confirm-title {
      font-size: 36rpx;
      font-weight: bold;
      color: $text-primary;
      display: block;
      margin-bottom: 16rpx;
    }

    .confirm-text {
      font-size: 30rpx;
      color: $text-secondary;
      display: block;
      margin-bottom: 40rpx;
    }

    .confirm-actions {
      display: flex;
      gap: 24rpx;

      .confirm-btn {
        flex: 1;
        height: 80rpx;
        border-radius: 40rpx;
        font-size: 30rpx;
        font-weight: bold;
        display: flex;
        align-items: center;
        justify-content: center;

        &::after { border: none; }

        &.cancel {
          background: #F0F0F0;
          color: $text-secondary;
        }

        &.danger {
          background: $danger;
          color: #fff;
        }
      }
    }
  }
}

.touchable {
  &:active {
    transform: scale(0.97);
    opacity: 0.9;
  }
}
</style>