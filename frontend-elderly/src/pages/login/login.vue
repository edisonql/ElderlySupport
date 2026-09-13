<template>
  <view class="login-page">
    <!-- 背景装饰 -->
    <view class="bg-decoration">
      <view class="circle circle-1"></view>
      <view class="circle circle-2"></view>
    </view>

    <!-- Logo和标题 -->
    <view class="header">
      <view class="logo-container">
        <image class="logo" src="/static/logo.png" mode="aspectFit"></image>
      </view>
      <text class="app-name">长者伴</text>
      <text class="app-slogan">让生活更美好</text>
    </view>

    <!-- 登录表单 -->
    <view class="form-card">
      <view class="form-header">
        <text class="form-title">{{ isRegister ? '注册账号' : '欢迎回来' }}</text>
        <text class="form-subtitle">{{ isRegister ? '创建您的专属账号' : '请输入手机号登录' }}</text>
      </view>

      <view class="input-group">
        <text class="input-label">手机号</text>
        <view class="input-wrapper">
          <text class="input-prefix">+86</text>
          <input
            class="input-field"
            type="number"
            v-model="phone"
            placeholder="请输入手机号"
            maxlength="11"
            placeholder-class="placeholder"
          />
        </view>
      </view>

      <view class="input-group">
        <text class="input-label">验证码</text>
        <view class="code-row">
          <view class="input-wrapper code-input-wrapper">
            <input
              class="input-field"
              type="number"
              v-model="code"
              placeholder="请输入验证码"
              maxlength="6"
              placeholder-class="placeholder"
            />
          </view>
          <button
            class="code-btn touchable"
            :class="{ disabled: counting }"
            :disabled="counting"
            @click="sendCode"
          >
            {{ counting ? `${countdown}秒` : '获取验证码' }}
          </button>
        </view>
      </view>

      <view v-if="isRegister" class="input-group">
        <text class="input-label">昵称</text>
        <view class="input-wrapper">
          <input
            class="input-field"
            type="text"
            v-model="nickname"
            placeholder="请输入您的昵称"
            maxlength="20"
            placeholder-class="placeholder"
          />
        </view>
      </view>

      <button class="submit-btn touchable" @click="handleSubmit">
        <text class="btn-text">{{ isRegister ? '注册' : '登录' }}</text>
      </button>

      <view class="switch-mode" @click="toggleMode">
        <text class="switch-text">{{ isRegister ? '已有账号？' : '没有账号？' }}</text>
        <text class="switch-link">{{ isRegister ? '去登录' : '去注册' }}</text>
      </view>
    </view>

    <!-- 底部协议 -->
    <view class="footer">
      <text class="footer-text">登录即表示同意</text>
      <text class="footer-link" @click="viewAgreement('user')">《用户协议》</text>
      <text class="footer-text">和</text>
      <text class="footer-link" @click="viewAgreement('privacy')">《隐私政策》</text>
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
    async sendCode() {
      if (!validatePhone(this.phone)) {
        showError('请输入正确的手机号');
        return;
      }

      try {
        await api.auth.sendCode(this.phone);
        showSuccess('验证码已发送');
        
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
            role: 1,
          });
        } else {
          result = await api.auth.login({
            phone: this.phone,
            code: this.code,
          });
        }

        uni.hideLoading();

        if (!result || !result.data) {
          showError('登录失败：返回数据格式错误');
          return;
        }

        const token = result.data.access_token || result.data.token;
        const user = result.data.user || result.data;
        
        if (!token) {
          showError('登录失败：未获取到Token');
          return;
        }

        setToken(token);
        setUserInfo(user);

        showSuccess(this.isRegister ? '注册成功' : '登录成功');

        setTimeout(() => {
          uni.reLaunch({
            url: '/pages/index/index',
          });
        }, 1000);
      } catch (error) {
        uni.hideLoading();
        showError(error.message || '登录失败，请重试');
      }
    },

    viewAgreement(type) {
      const urls = {
        user: 'https://example.com/agreement/user.html', // TODO: 替换为实际用户协议地址
        privacy: 'https://example.com/agreement/privacy.html', // TODO: 替换为实际隐私政策地址
      };
      uni.setClipboardData({
        data: `请访问 ${urls[type]} 查看协议内容`,
        showToast: false,
      });
    },

    toggleMode() {
      this.isRegister = !this.isRegister;
      this.code = '';
      this.nickname = '';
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

.login-page {
  min-height: 100vh;
  background: linear-gradient(165deg, $primary 0%, $primary-light 50%, #4A9178 100%);
  padding: 80rpx 48rpx 60rpx;
  position: relative;
  overflow: hidden;
}

// 背景装饰
.bg-decoration {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  pointer-events: none;

  .circle {
    position: absolute;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.08);
  }

  .circle-1 {
    width: 400rpx;
    height: 400rpx;
    top: -100rpx;
    right: -100rpx;
  }

  .circle-2 {
    width: 300rpx;
    height: 300rpx;
    bottom: 200rpx;
    left: -150rpx;
  }
}

// Logo区域
.header {
  text-align: center;
  margin-bottom: 60rpx;
  position: relative;
  z-index: 2;

  .logo-container {
    width: 160rpx;
    height: 160rpx;
    margin: 0 auto 32rpx;
    background: $bg-card;
    border-radius: 40rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 16rpx 48rpx rgba(0, 0, 0, 0.15);

    .logo {
      width: 120rpx;
      height: 120rpx;
    }
  }

  .app-name {
    display: block;
    font-size: 56rpx;
    font-weight: 700;
    color: #FFFFFF;
    letter-spacing: 4rpx;
    margin-bottom: 16rpx;
    text-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.1);
  }

  .app-slogan {
    display: block;
    font-size: 30rpx;
    color: rgba(255, 255, 255, 0.85);
    letter-spacing: 2rpx;
  }
}

// 表单卡片
.form-card {
  background: $bg-card;
  border-radius: 36rpx;
  padding: 56rpx 44rpx;
  box-shadow: 0 20rpx 60rpx rgba(0, 0, 0, 0.12);
  position: relative;
  z-index: 2;

  .form-header {
    text-align: center;
    margin-bottom: 48rpx;

    .form-title {
      display: block;
      font-size: 44rpx;
      font-weight: 700;
      color: $text-primary;
      margin-bottom: 12rpx;
    }

    .form-subtitle {
      display: block;
      font-size: 28rpx;
      color: $text-muted;
    }
  }

  .input-group {
    margin-bottom: 36rpx;

    .input-label {
      display: block;
      font-size: 32rpx;
      font-weight: 600;
      color: $text-primary;
      margin-bottom: 16rpx;
    }

    .input-wrapper {
      display: flex;
      align-items: center;
      background: $bg-warm;
      border-radius: 20rpx;
      border: 3rpx solid transparent;
      padding: 0 28rpx;
      height: 100rpx;
      transition: all 0.3s ease;

      &:focus-within {
        border-color: $primary;
        background: #FFFFFF;
      }

      .input-prefix {
        font-size: 32rpx;
        color: $text-secondary;
        margin-right: 16rpx;
        padding-right: 16rpx;
        border-right: 2rpx solid $bg-soft;
      }

      .input-field {
        flex: 1;
        font-size: 34rpx;
        color: $text-primary;
        height: 100%;
      }
    }

    .placeholder {
      color: #AAAAAA;
      font-size: 32rpx;
    }

    .code-row {
      display: flex;
      gap: 20rpx;

      .code-input-wrapper {
        flex: 1;
      }

      .code-btn {
        width: 220rpx;
        height: 100rpx;
        line-height: 100rpx;
        padding: 0;
        font-size: 30rpx;
        font-weight: 600;
        color: $primary;
        background: rgba(45, 90, 74, 0.1);
        border-radius: 20rpx;
        border: none;

        &.disabled {
          color: $text-muted;
          background: $bg-soft;
        }
      }
    }
  }

  .submit-btn {
    width: 100%;
    height: 108rpx;
    margin-top: 20rpx;
    background: linear-gradient(135deg, $primary 0%, $primary-light 100%);
    border-radius: 28rpx;
    border: none;
    box-shadow: 0 12rpx 32rpx rgba(45, 90, 74, 0.25);
    display: flex;
    align-items: center;
    justify-content: center;

    .btn-text {
      font-size: 38rpx;
      font-weight: 700;
      color: #FFFFFF;
      letter-spacing: 4rpx;
    }
  }

  .switch-mode {
    margin-top: 36rpx;
    text-align: center;

    .switch-text {
      font-size: 30rpx;
      color: $text-muted;
    }

    .switch-link {
      font-size: 30rpx;
      color: $primary;
      font-weight: 600;
    }
  }
}

// 底部协议
.footer {
  text-align: center;
  margin-top: 48rpx;
  position: relative;
  z-index: 2;

  .footer-text {
    font-size: 26rpx;
    color: rgba(255, 255, 255, 0.7);
  }

  .footer-link {
    font-size: 26rpx;
    color: rgba(255, 255, 255, 0.9);
    text-decoration: underline;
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
