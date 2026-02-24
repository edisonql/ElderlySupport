<template>
  <view class="login-page">
    <view class="header">
      <image class="logo" src="/static/logo.png" mode="aspectFit"></image>
      <text class="title">长者伴</text>
      <text class="subtitle">让生活更美好</text>
    </view>

    <view class="form">
      <view class="input-group">
        <text class="label">手机号</text>
        <input
          class="input"
          type="number"
          v-model="phone"
          placeholder="请输入手机号"
          maxlength="11"
          placeholder-class="placeholder"
        />
      </view>

      <view class="input-group">
        <text class="label">验证码</text>
        <view class="code-row">
          <input
            class="input code-input"
            type="number"
            v-model="code"
            placeholder="请输入验证码"
            maxlength="6"
            placeholder-class="placeholder"
          />
          <button
            class="code-btn"
            :disabled="counting"
            @click="sendCode"
          >
            {{ counting ? `${countdown}秒后重试` : '获取验证码' }}
          </button>
        </view>
      </view>

      <view v-if="isRegister" class="input-group">
        <text class="label">昵称</text>
        <input
          class="input"
          type="text"
          v-model="nickname"
          placeholder="请输入昵称"
          maxlength="20"
          placeholder-class="placeholder"
        />
      </view>

      <button class="submit-btn" @click="handleSubmit">
        {{ isRegister ? '注册' : '登录' }}
      </button>

      <view class="switch-mode" @click="toggleMode">
        {{ isRegister ? '已有账号？去登录' : '没有账号？去注册' }}
      </view>
    </view>

    <view class="tips">
      <text class="tip-text">登录即表示同意</text>
      <text class="link">《用户协议》</text>
      <text class="tip-text">和</text>
      <text class="link">《隐私政策》</text>
    </view>
  </view>
</template>

<script>
import api from '@/common/api.js';
import { validatePhone, setToken, setUserInfo, showError, showSuccess } from '@/common/utils.js';

export default {
  data() {
    return {
      phone: '',
      code: '',
      nickname: '',
      isRegister: false,
      counting: false,
      countdown: 60,
    };
  },

  methods: {
    // 发送验证码
    async sendCode() {
      if (!validatePhone(this.phone)) {
        showError('请输入正确的手机号');
        return;
      }

      try {
        await api.auth.sendCode(this.phone);
        showSuccess('验证码已发送');
        
        // 开始倒计时
        this.counting = true;
        this.countdown = 60;
        const timer = setInterval(() => {
          this.countdown--;
          if (this.countdown <= 0) {
            clearInterval(timer);
            this.counting = false;
          }
        }, 1000);
      } catch (error) {
        console.error('发送验证码失败:', error);
      }
    },

    // 提交表单
    async handleSubmit() {
      if (!validatePhone(this.phone)) {
        showError('请输入正确的手机号');
        return;
      }

      if (!this.code || this.code.length < 4) {
        showError('请输入验证码');
        return;
      }

      if (this.isRegister && !this.nickname) {
        showError('请输入昵称');
        return;
      }

      try {
        uni.showLoading({ title: '处理中...' });

        let result;
        if (this.isRegister) {
          result = await api.auth.register({
            phone: this.phone,
            code: this.code,
            nickname: this.nickname,
            role: 1, // 老人角色
          });
        } else {
          result = await api.auth.login({
            phone: this.phone,
            code: this.code,
          });
        }

        console.log('登录返回结果:', result);

        uni.hideLoading();

        // 检查返回数据结构
        if (!result || !result.data) {
          showError('登录失败：返回数据格式错误');
          console.error('返回数据格式错误:', result);
          return;
        }

        // 保存用户信息和 Token
        const token = result.data.access_token || result.data.token;
        const user = result.data.user || result.data;
        
        console.log('Token:', token);
        console.log('User:', user);
        
        if (!token) {
          showError('登录失败：未获取到Token');
          return;
        }

        setToken(token);
        setUserInfo(user);

        showSuccess(this.isRegister ? '注册成功' : '登录成功');

        // 跳转到首页
        setTimeout(() => {
          uni.reLaunch({
            url: '/pages/index/index',
          });
        }, 1000);
      } catch (error) {
        uni.hideLoading();
        console.error('提交失败详情:', error);
        showError(error.message || '登录失败，请重试');
      }
    },

    // 切换登录/注册模式
    toggleMode() {
      this.isRegister = !this.isRegister;
      this.code = '';
      this.nickname = '';
    },
  },
};
</script>

<style lang="scss" scoped>
.login-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 100rpx 60rpx;
}

.header {
  text-align: center;
  margin-bottom: 120rpx;

  .logo {
    width: 160rpx;
    height: 160rpx;
    border-radius: 40rpx;
    margin-bottom: 40rpx;
  }

  .title {
    display: block;
    font-size: 64rpx;
    font-weight: bold;
    color: #FFFFFF;
    margin-bottom: 16rpx;
  }

  .subtitle {
    display: block;
    font-size: 32rpx;
    color: rgba(255, 255, 255, 0.8);
  }
}

.form {
  background: #FFFFFF;
  border-radius: 32rpx;
  padding: 60rpx 40rpx;
  margin-bottom: 60rpx;

  .input-group {
    margin-bottom: 48rpx;

    .label {
      display: block;
      font-size: 36rpx;
      font-weight: 500;
      color: #333333;
      margin-bottom: 24rpx;
    }

    .input {
      width: 100%;
      height: 88rpx;
      padding: 0 32rpx;
      font-size: 36rpx;
      background: #F7F8FA;
      border-radius: 16rpx;
      border: 2rpx solid transparent;

      &:focus {
        border-color: #1989FA;
        background: #FFFFFF;
      }
    }

    .placeholder {
      color: #999999;
      font-size: 32rpx;
    }

    .code-row {
      display: flex;
      align-items: center;
      gap: 16rpx;

      .code-input {
        flex: 1;
      }

      .code-btn {
        width: 240rpx;
        height: 88rpx;
        line-height: 88rpx;
        padding: 0;
        font-size: 32rpx;
        color: #1989FA;
        background: #E6F2FF;
        border-radius: 16rpx;
        border: none;

        &:disabled {
          color: #999999;
          background: #F2F3F5;
        }
      }
    }
  }

  .submit-btn {
    width: 100%;
    height: 96rpx;
    line-height: 96rpx;
    margin-top: 40rpx;
    font-size: 40rpx;
    font-weight: 500;
    color: #FFFFFF;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    border-radius: 48rpx;
    border: none;
  }

  .switch-mode {
    margin-top: 32rpx;
    text-align: center;
    font-size: 32rpx;
    color: #1989FA;
  }
}

.tips {
  text-align: center;
  font-size: 28rpx;
  color: rgba(255, 255, 255, 0.8);

  .link {
    color: #FFFFFF;
    text-decoration: underline;
  }
}
</style>

