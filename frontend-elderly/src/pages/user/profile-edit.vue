<template>
  <view class="edit-page">
    <view class="form">
      <!-- 头像 -->
      <view class="form-item avatar-item" @click="changeAvatar">
        <text class="item-label">头像</text>
        <view class="avatar-row">
          <image
            class="avatar"
            :src="form.avatar || '/static/avatar-default.png'"
            mode="aspectFill"
          ></image>
          <text class="arrow">›</text>
        </view>
      </view>

      <!-- 昵称 -->
      <view class="form-item">
        <text class="item-label">昵称</text>
        <input
          class="item-input"
          v-model="form.nickname"
          placeholder="请输入昵称"
          maxlength="20"
          placeholder-class="placeholder"
        />
      </view>

      <!-- 真实姓名 -->
      <view class="form-item">
        <text class="item-label">真实姓名</text>
        <input
          class="item-input"
          v-model="form.realName"
          placeholder="请输入真实姓名"
          maxlength="20"
          placeholder-class="placeholder"
        />
      </view>

      <!-- 性别 -->
      <view class="form-item">
        <text class="item-label">性别</text>
        <view class="gender-options">
          <view
            class="gender-btn"
            :class="{ active: form.gender === 1 }"
            @click="form.gender = 1"
          >男</view>
          <view
            class="gender-btn"
            :class="{ active: form.gender === 2 }"
            @click="form.gender = 2"
          >女</view>
          <view
            class="gender-btn"
            :class="{ active: form.gender === 0 }"
            @click="form.gender = 0"
          >保密</view>
        </view>
      </view>

      <!-- 出生日期 -->
      <picker
        mode="date"
        :value="form.birthDate"
        :end="today"
        @change="onBirthDateChange"
      >
        <view class="form-item">
          <text class="item-label">出生日期</text>
          <view class="value-row">
            <text class="item-value" :class="{ muted: !form.birthDate }">{{ form.birthDate || '请选择' }}</text>
            <text class="arrow">›</text>
          </view>
        </view>
      </picker>

      <!-- 地址 -->
      <view class="form-item">
        <text class="item-label">地址</text>
        <input
          class="item-input"
          v-model="form.address"
          placeholder="请输入地址"
          maxlength="100"
          placeholder-class="placeholder"
        />
      </view>

      <!-- 个人简介 -->
      <view class="form-item textarea-item">
        <text class="item-label">个人简介</text>
        <textarea
          class="item-textarea"
          v-model="form.bio"
          placeholder="介绍一下自己..."
          maxlength="200"
          placeholder-class="placeholder"
        />
      </view>
    </view>

    <!-- 保存按钮 -->
    <view class="save-bar">
      <button class="save-btn" @click="save">保存</button>
    </view>
  </view>
</template>

<script>
import api from '@/common/api.js';
import { setUserInfo, showSuccess, showError, showLoading, hideLoading } from '@/common/utils.js';

export default {
  data() {
    return {
      today: new Date().toISOString().slice(0, 10),
      form: {
        avatar: '',
        nickname: '',
        realName: '',
        gender: 0,
        birthDate: '',
        address: '',
        bio: '',
      },
    };
  },

  onShow() {
    this.loadProfile();
  },

  methods: {
    async loadProfile() {
      try {
        showLoading('加载中...');
        const res = await api.user.profile();
        const p = res.data || res;
        this.form = {
          avatar: p.avatar || '',
          nickname: p.nickname || '',
          realName: p.realName || '',
          gender: p.gender ?? 0,
          birthDate: p.birthDate ? p.birthDate.substring(0, 10) : '',
          address: p.address || '',
          bio: p.bio || '',
        };
        hideLoading();
      } catch (err) {
        hideLoading();
        console.error('加载用户信息失败:', err);
      }
    },

    async changeAvatar() {
      try {
        const [filePath] = await new Promise((resolve, reject) => {
          uni.chooseImage({
            count: 1,
            sizeType: ['compressed'],
            sourceType: ['album', 'camera'],
            success: (res) => resolve(res.tempFilePaths),
            fail: reject,
          });
        });
        if (!filePath) return;
        showLoading('上传中...');
        const uploadRes = await api.upload.image(filePath);
        this.form.avatar = uploadRes.data.url;
        hideLoading();
      } catch (err) {
        hideLoading();
        console.error('上传头像失败:', err);
      }
    },

    onBirthDateChange(event) {
      this.form.birthDate = event.detail.value;
    },

    async save() {
      if (!this.form.nickname) {
        showError('请填写昵称');
        return;
      }
      if (
        this.form.birthDate &&
        !/^\d{4}-\d{2}-\d{2}$/.test(this.form.birthDate)
      ) {
        showError('出生日期格式不正确');
        return;
      }
      if (this.form.birthDate && this.form.birthDate > this.today) {
        showError('出生日期不能晚于今天');
        return;
      }
      try {
        showLoading('保存中...');
        const res = await api.user.updateProfile({
          nickname: this.form.nickname,
          avatar: this.form.avatar,
          realName: this.form.realName,
          gender: this.form.gender,
          birthDate: this.form.birthDate,
          address: this.form.address,
          bio: this.form.bio,
        });
        // 同步更新本地存储的用户信息
        const userInfo = uni.getStorageSync('userInfo') || {};
        userInfo.nickname = this.form.nickname;
        userInfo.avatar = this.form.avatar;
        setUserInfo(userInfo);
        hideLoading();
        showSuccess('保存成功');
        setTimeout(() => uni.navigateBack(), 1000);
      } catch (err) {
        hideLoading();
        console.error('保存失败:', err);
      }
    },
  },
};
</script>

<style lang="scss" scoped>
.edit-page {
  min-height: 100vh;
  background: #FBF8F4;
  padding-bottom: 160rpx;
}

.form {
  .form-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: #FFFFFF;
    padding: 32rpx;
    margin-bottom: 2rpx;

    .item-label {
      font-size: 32rpx;
      color: #333333;
      flex-shrink: 0;
      margin-right: 24rpx;
      min-width: 120rpx;
    }

    .item-input {
      flex: 1;
      text-align: right;
      font-size: 32rpx;
      color: #333333;
    }

    .value-row {
      display: flex;
      align-items: center;
      flex: 1;
      justify-content: flex-end;

      .item-value {
        font-size: 32rpx;
        color: #333333;

        &.muted {
          color: #999999;
        }
      }
    }

    .arrow {
      font-size: 40rpx;
      color: #CCCCCC;
      margin-left: 12rpx;
    }

    &.avatar-item {
      .avatar-row {
        display: flex;
        align-items: center;

        .avatar {
          width: 100rpx;
          height: 100rpx;
          border-radius: 50%;
          margin-right: 12rpx;
        }
      }
    }

    &.textarea-item {
      flex-direction: column;
      align-items: flex-start;

      .item-label {
        margin-bottom: 16rpx;
      }

      .item-textarea {
        width: 100%;
        min-height: 160rpx;
        font-size: 32rpx;
        color: #333333;
        line-height: 1.6;
      }
    }

    .gender-options {
      display: flex;
      gap: 16rpx;

      .gender-btn {
        padding: 12rpx 32rpx;
        font-size: 28rpx;
        color: #666666;
        background: #F5F5F5;
        border-radius: 32rpx;

        &.active {
          color: #FFFFFF;
          background: #2D5A4A;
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

.placeholder {
  color: #999999;
}
</style>