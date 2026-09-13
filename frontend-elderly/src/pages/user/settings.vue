<template>
  <view class="settings-page">
    <view class="settings-group">
      <view class="group-title">显示设置</view>
      <view class="group-card">
        <view class="setting-item">
          <text class="item-label">字体大小</text>
          <view class="font-size-control">
            <text class="size-label size-small">小</text>
            <slider
              class="size-slider"
              :value="fontSizeIndex"
              :min="0"
              :max="4"
              :step="1"
              @change="onFontSizeChange"
              activeColor="#2D5A4A"
              block-size="20"
            />
            <text class="size-label size-large">大</text>
          </view>
          <text class="item-value">{{ fontSizeLabels[fontSizeIndex] }}</text>
        </view>
      </view>
    </view>

    <view class="settings-group">
      <view class="group-title">语音设置</view>
      <view class="group-card">
        <view class="setting-item">
          <text class="item-label">语音播报速度</text>
          <view class="speed-control">
            <text class="speed-label">慢</text>
            <slider
              class="speed-slider"
              :value="voiceSpeedIndex"
              :min="0"
              :max="4"
              :step="1"
              @change="onVoiceSpeedChange"
              activeColor="#2D5A4A"
              block-size="20"
            />
            <text class="speed-label">快</text>
          </view>
          <text class="item-value">{{ voiceSpeedLabels[voiceSpeedIndex] }}</text>
        </view>
      </view>
    </view>

    <view class="settings-group">
      <view class="group-title">其他</view>
      <view class="group-card">
        <view class="setting-item switch-item" @click="toggleNightMode">
          <text class="item-label">夜间模式</text>
          <text class="switch" :class="{ on: nightMode }">
            <text class="switch-knob"></text>
          </text>
        </view>
      </view>
    </view>

    <view class="save-bar">
      <button class="save-btn" @click="save">保存设置</button>
    </view>
  </view>
</template>

<script>
import api from '@/common/api.js';
import { showSuccess, showError, showLoading, hideLoading } from '@/common/utils.js';

export default {
  data() {
    return {
      fontSizeIndex: 2,
      voiceSpeedIndex: 2,
      nightMode: false,
      fontSizeLabels: ['极小', '小', '标准', '大', '极大'],
      voiceSpeedLabels: ['0.5x', '0.75x', '1.0x', '1.25x', '1.5x'],
      fontSizeMap: [12, 14, 16, 18, 20],
      voiceSpeedMap: [0.5, 0.75, 1.0, 1.25, 1.5],
    };
  },

  onShow() {
    this.loadSettings();
  },

  methods: {
    async loadSettings() {
      try {
        const res = await api.user.profile();
        const p = res.data || res;
        const fontSize = p.fontSize || 16;
        const voiceSpeed = p.voiceSpeed || 1.0;
        this.fontSizeIndex = this.fontSizeMap.indexOf(fontSize);
        if (this.fontSizeIndex < 0) this.fontSizeIndex = 2;
        this.voiceSpeedIndex = this.voiceSpeedMap.indexOf(voiceSpeed);
        if (this.voiceSpeedIndex < 0) this.voiceSpeedIndex = 2;
        this.nightMode = p.nightMode || false;
      } catch (err) {
        console.error('加载设置失败:', err);
      }
    },

    onFontSizeChange(e) {
      this.fontSizeIndex = e.detail.value;
    },

    onVoiceSpeedChange(e) {
      this.voiceSpeedIndex = e.detail.value;
    },

    toggleNightMode() {
      this.nightMode = !this.nightMode;
    },

    async save() {
      try {
        showLoading('保存中...');
        await api.user.settings({
          fontSize: this.fontSizeMap[this.fontSizeIndex],
          voiceSpeed: this.voiceSpeedMap[this.voiceSpeedIndex],
          nightMode: this.nightMode,
        });
        hideLoading();
        showSuccess('保存成功');
        setTimeout(() => uni.navigateBack(), 1000);
      } catch (err) {
        hideLoading();
        console.error('保存设置失败:', err);
      }
    },
  },
};
</script>

<style lang="scss" scoped>
.settings-page {
  min-height: 100vh;
  background: #FBF8F4;
  padding-bottom: 160rpx;
}

.settings-group {
  padding: 32rpx 32rpx 0;

  .group-title {
    font-size: 28rpx;
    font-weight: 600;
    color: #6B6B6B;
    margin-bottom: 16rpx;
    padding-left: 8rpx;
  }

  .group-card {
    background: #FFFFFF;
    border-radius: 24rpx;
    overflow: hidden;
    box-shadow: 0 6rpx 20rpx rgba(45, 90, 74, 0.05);
  }

  .setting-item {
    padding: 32rpx 28rpx;
    border-bottom: 2rpx solid #F0E8DE;

    &:last-child {
      border-bottom: none;
    }

    .item-label {
      display: block;
      font-size: 32rpx;
      font-weight: 500;
      color: #1A1A1A;
      margin-bottom: 20rpx;
    }

    .item-value {
      display: block;
      text-align: center;
      font-size: 28rpx;
      color: #2D5A4A;
      margin-top: 8rpx;
    }

    .font-size-control,
    .speed-control {
      display: flex;
      align-items: center;
      gap: 16rpx;

      .size-slider,
      .speed-slider {
        flex: 1;
      }

      .size-label,
      .speed-label {
        font-size: 26rpx;
        color: #999999;
        flex-shrink: 0;
      }

      .size-small { font-size: 24rpx; }
      .size-large { font-size: 32rpx; }
    }

    &.switch-item {
      display: flex;
      align-items: center;
      justify-content: space-between;

      .item-label {
        margin-bottom: 0;
      }

      .switch {
        width: 88rpx;
        height: 48rpx;
        background: #DCDCDC;
        border-radius: 24rpx;
        position: relative;
        transition: background 0.3s;

        &.on {
          background: #2D5A4A;
        }

        .switch-knob {
          position: absolute;
          top: 4rpx;
          left: 4rpx;
          width: 40rpx;
          height: 40rpx;
          background: #FFFFFF;
          border-radius: 50%;
          transition: left 0.3s;
          box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.15);
        }

        &.on .switch-knob {
          left: 44rpx;
        }
      }
    }
  }
}

.save-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 24rpx 32rpx;
  background: #FFFFFF;
  border-top: 2rpx solid #F0E8DE;

  .save-btn {
    width: 100%;
    height: 88rpx;
    line-height: 88rpx;
    text-align: center;
    font-size: 36rpx;
    font-weight: 600;
    color: #FFFFFF;
    background: #2D5A4A;
    border-radius: 44rpx;
    border: none;
  }
}
</style>