<template>
  <view class="records-page">
    <!-- 筛选 -->
    <view class="filter-bar">
      <view class="filter-tabs">
        <text
          v-for="tab in filterTabs"
          :key="tab.value"
          class="filter-tab touchable"
          :class="{ active: currentFilter === tab.value }"
          @click="switchFilter(tab.value)"
        >{{ tab.label }}</text>
      </view>
    </view>

    <!-- 记录列表 -->
    <view class="records-list">
      <view v-if="records.length === 0" class="empty-state">
        <view class="empty-icon">📝</view>
        <text class="empty-text">暂无健康记录</text>
        <text class="empty-hint">快去首页记录您的健康数据吧</text>
      </view>

      <view v-for="record in records" :key="record.id" class="record-card">
        <view class="record-left">
          <view class="record-icon" :class="getRecordIconClass(record.type)">
            <text>{{ getRecordIcon(record.type) }}</text>
          </view>
        </view>
        <view class="record-content">
          <view class="record-top">
            <text class="record-type">{{ getRecordType(record.type) }}</text>
            <text class="record-time">{{ formatTime(record.measuredAt) }}</text>
          </view>
          <text class="record-value">{{ formatRecordValue(record) }}</text>
        </view>
        <view class="record-delete touchable" @click="confirmDelete(record)">
          <text class="delete-icon">🗑️</text>
        </view>
      </view>

      <!-- 加载更多 -->
      <view v-if="hasMore" class="load-more touchable" @click="loadMore">
        <text>加载更多</text>
      </view>
      <view v-if="records.length > 0 && !hasMore" class="no-more">
        <text>没有更多了</text>
      </view>
    </view>

    <!-- 删除确认弹窗 -->
    <view v-if="showDeleteConfirm" class="modal-overlay" @click="showDeleteConfirm = false">
      <view class="confirm-modal" @click.stop>
        <text class="confirm-title">确认删除</text>
        <text class="confirm-text">确定要删除这条{{ getRecordType(deleteTarget?.type) }}记录吗？</text>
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
import { formatRelativeTime, showError, showSuccess, eventBus, EVENTS } from '@/common/utils.js';

export default {
  data() {
    return {
      filterTabs: [
        { label: '全部', value: 0 },
        { label: '血压', value: 1 },
        { label: '血糖', value: 2 },
        { label: '心率', value: 3 },
        { label: '体温', value: 4 },
        { label: '体重', value: 5 },
      ],
      currentFilter: 0,
      records: [],
      page: 1,
      limit: 20,
      hasMore: true,
      isLoading: false,
      showDeleteConfirm: false,
      deleteTarget: null,
    };
  },

  onShow() {
    this.refresh();
  },

  methods: {
    async refresh() {
      this.page = 1;
      this.hasMore = true;
      this.records = [];
      await this.loadRecords();
    },

    switchFilter(type) {
      this.currentFilter = type;
      this.refresh();
    },

    async loadRecords() {
      if (this.isLoading || !this.hasMore) return;
      this.isLoading = true;

      try {
        const params = {
          page: this.page,
          limit: this.limit,
        };
        if (this.currentFilter > 0) {
          params.type = this.currentFilter;
        }

        const res = await api.health.records.list(params);
        const list = res.data.list || [];
        this.records = [...this.records, ...list];
        this.hasMore = list.length >= this.limit;
      } catch (error) {
        showError('获取记录失败');
      } finally {
        this.isLoading = false;
      }
    },

    async loadMore() {
      this.page++;
      await this.loadRecords();
    },

    confirmDelete(record) {
      this.deleteTarget = record;
      this.showDeleteConfirm = true;
    },

    async doDelete() {
      if (!this.deleteTarget) return;
      try {
        await api.health.records.delete(this.deleteTarget.id);
        showSuccess('删除成功');
        eventBus.emit(EVENTS.HEALTH_RECORD_DELETED, { recordId: this.deleteTarget.id });
        this.showDeleteConfirm = false;
        this.deleteTarget = null;
        this.records = this.records.filter(r => r.id !== this.deleteTarget?.id);
        // Refresh from server
        this.refresh();
      } catch (error) {
        showError('删除失败');
      }
    },

    getRecordIcon(type) {
      const icons = { 1: '🩺', 2: '🩸', 3: '💗', 4: '🌡️', 5: '⚖️' };
      return icons[type] || '📝';
    },

    getRecordIconClass(type) {
      const classes = { 1: 'icon-bp', 2: 'icon-sugar', 3: 'icon-hr', 4: 'icon-temp', 5: 'icon-weight' };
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
  },
};
</script>

<style lang="scss" scoped>
$primary: #2D5A4A;
$primary-light: #3D7A64;
$danger: #E74C3C;
$text-primary: #1A1A1A;
$text-secondary: #4A4A4A;
$text-muted: #999;
$bg-page: #FBF8F4;
$bg-card: #FFFFFF;

.records-page {
  min-height: 100vh;
  background: $bg-page;
}

.filter-bar {
  background: $bg-card;
  padding: 20rpx 32rpx;
  position: sticky;
  top: 0;
  z-index: 10;

  .filter-tabs {
    display: flex;
    gap: 16rpx;
    overflow-x: auto;
    white-space: nowrap;

    .filter-tab {
      font-size: 28rpx;
      color: $text-secondary;
      padding: 12rpx 28rpx;
      border-radius: 28rpx;
      background: #F0F0F0;

      &.active {
        background: $primary;
        color: #fff;
      }
    }
  }
}

.records-list {
  padding: 24rpx 32rpx;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 120rpx 0;

  .empty-icon { font-size: 80rpx; margin-bottom: 20rpx; }
  .empty-text { font-size: 32rpx; color: $text-muted; margin-bottom: 12rpx; }
  .empty-hint { font-size: 28rpx; color: $text-muted; }
}

.record-card {
  background: $bg-card;
  border-radius: 20rpx;
  padding: 28rpx 32rpx;
  margin-bottom: 20rpx;
  display: flex;
  align-items: center;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.04);

  .record-left {
    margin-right: 24rpx;

    .record-icon {
      width: 80rpx;
      height: 80rpx;
      border-radius: 20rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 40rpx;

      &.icon-bp { background: rgba(33, 150, 243, 0.15); }
      &.icon-sugar { background: rgba(255, 152, 0, 0.15); }
      &.icon-hr { background: rgba(233, 30, 99, 0.15); }
      &.icon-temp { background: rgba(255, 150, 100, 0.15); }
      &.icon-weight { background: rgba(76, 175, 80, 0.15); }
    }
  }

  .record-content {
    flex: 1;

    .record-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8rpx;

      .record-type {
        font-size: 30rpx;
        font-weight: 600;
        color: $text-primary;
      }

      .record-time {
        font-size: 24rpx;
        color: $text-muted;
      }
    }

    .record-value {
      font-size: 36rpx;
      font-weight: bold;
      color: $text-secondary;
    }
  }

  .record-delete {
    margin-left: 20rpx;
    padding: 12rpx;

    .delete-icon {
      font-size: 36rpx;
    }
  }
}

.load-more {
  text-align: center;
  padding: 32rpx;
  color: $primary;
  font-size: 28rpx;
}

.no-more {
  text-align: center;
  padding: 32rpx;
  color: $text-muted;
  font-size: 26rpx;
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