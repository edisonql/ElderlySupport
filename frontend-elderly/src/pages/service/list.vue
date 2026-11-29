<template>
  <view class="service-page">
    <view class="header-section">
      <view class="header-icon">💝</view>
      <text class="header-title">开通AI无忧陪伴</text>
      <text class="header-subtitle">让关爱24小时在线，每天都是好心情</text>
    </view>

    <!-- 套餐列表 -->
    <view class="package-list">
      <view 
        v-for="(item, index) in services" 
        :key="item.id"
        class="package-item touchable"
        :class="{ active: selectedId === item.id }"
        @click="selectedId = item.id"
      >
        <view class="package-content">
          <text class="package-name">{{ item.name }}</text>
          <text class="package-desc">{{ item.description }}</text>
        </view>
        <view class="package-price">
          <text class="price-symbol">¥</text>
          <text class="price-num">{{ item.price }}</text>
          <text class="price-unit">/{{ item.unit }}</text>
        </view>
        <view v-if="selectedId === item.id" class="check-icon">✓</view>
      </view>
    </view>

    <!-- 加载中 -->
    <view v-if="isLoading" class="loading-state">
      <text>加载中...</text>
    </view>

    <!-- 底部操作区 -->
    <view class="bottom-action safe-bottom">
      <view class="action-buttons">
        <button class="btn-share touchable" open-type="share">
          <text class="btn-icon">👨‍👩‍👧</text>
          <text>发给子女代付</text>
        </button>
        <button 
          class="btn-pay touchable" 
          :disabled="!selectedId || isPaying"
          @click="showPaymentOptions = true"
        >
          <text>立即开通</text>
        </button>
      </view>
    </view>

    <!-- 支付方式弹窗 -->
    <view class="payment-modal" :class="{ show: showPaymentOptions }" @click="showPaymentOptions = false">
      <view class="modal-content" @click.stop>
        <view class="modal-header">
          <text class="modal-title">选择支付方式</text>
          <text class="close-btn touchable" @click="showPaymentOptions = false">×</text>
        </view>
        <view class="payment-methods">
          <view class="method-item touchable" @click="handlePay('wechat')">
            <view class="method-left">
              <text class="method-icon wechat">💬</text>
              <text class="method-name">微信支付</text>
            </view>
            <text class="arrow">></text>
          </view>
          <view class="method-item touchable" @click="handlePay('alipay')">
            <view class="method-left">
              <text class="method-icon alipay">💳</text>
              <text class="method-name">支付宝支付</text>
            </view>
            <text class="arrow">></text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import api from '@/common/api.js';
import { showError } from '@/common/utils.js';

export default {
  data() {
    return {
      services: [],
      selectedId: null,
      isLoading: true,
      isPaying: false,
      showPaymentOptions: false,
    };
  },

  onLoad() {
    this.fetchServices();
  },

  onShareAppMessage() {
    // 模拟发给子女代付的分享卡片
    const selectedService = this.services.find(s => s.id === this.selectedId);
    const title = selectedService 
      ? `孩子，我想开通长者伴【${selectedService.name}】，帮我付一下吧~` 
      : '孩子，帮我开通长者伴AI陪伴服务吧~';
      
    return {
      title,
      path: '/pages/index/index'
    };
  },

  methods: {
    async fetchServices() {
      this.isLoading = true;
      try {
        const res = await api.order.services({ category: 'ai_companion' });
        // api.js 已 resolve 响应体，列表直接在 res.list 上
        this.services = res.list || res.data?.list || [];
        if (this.services.length > 0) {
          // 默认选中第一个（最便宜的），对老年人最友好
          this.selectedId = this.services[0].id;
        }
      } catch (error) {
        showError('获取服务列表失败');
      } finally {
        this.isLoading = false;
      }
    },

    async handlePay(method) {
      if (!this.selectedId) return;
      this.showPaymentOptions = false;
      this.isPaying = true;
      
      uni.showLoading({ title: '支付中...', mask: true });
      
      try {
        const res = await api.order.buyService({
          serviceId: this.selectedId,
          paymentMethod: method
        });

        uni.hideLoading();
        // api.js 已 resolve 响应体：{ success, orderNo, amount, ... }
        if (!res || !res.success || !res.orderNo) {
          throw new Error('订单创建失败');
        }

        uni.showModal({
          title: '订单已创建',
          content: `订单号 ${res.orderNo}，应付 ¥${res.amount}。支付服务尚未配置，暂不能完成支付。`,
          showCancel: false,
          confirmText: '知道了',
          success: () => {
            uni.navigateBack({ fallback: true });
          },
        });
        
      } catch (error) {
        uni.hideLoading();
        showError('支付失败，请重试');
      } finally {
        this.isPaying = false;
      }
    }
  }
};
</script>

<style lang="scss" scoped>
$primary: #2D5A4A;
$primary-light: #3D7A64;
$accent: #E07B39;
$text-primary: #1A1A1A;
$text-secondary: #4A4A4A;
$bg-page: #FBF8F4;
$bg-card: #FFFFFF;

.service-page {
  min-height: 100vh;
  background: $bg-page;
  padding-bottom: 200rpx;
}

.header-section {
  padding: 60rpx 40rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  background: linear-gradient(180deg, rgba(45, 90, 74, 0.1) 0%, $bg-page 100%);
  
  .header-icon {
    font-size: 80rpx;
    margin-bottom: 20rpx;
  }
  
  .header-title {
    font-size: 48rpx;
    font-weight: bold;
    color: $text-primary;
    margin-bottom: 16rpx;
  }
  
  .header-subtitle {
    font-size: 32rpx;
    color: $text-secondary;
  }
}

.package-list {
  padding: 0 32rpx;
  
  .package-item {
    background: $bg-card;
    border-radius: 24rpx;
    padding: 40rpx;
    margin-bottom: 32rpx;
    border: 4rpx solid transparent;
    display: flex;
    justify-content: space-between;
    align-items: center;
    position: relative;
    box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.04);
    
    &.active {
      border-color: $accent;
      background: rgba(224, 123, 57, 0.05);
    }
    
    .package-content {
      flex: 1;
      padding-right: 40rpx;
      
      .package-name {
        font-size: 40rpx;
        font-weight: bold;
        color: $text-primary;
        display: block;
        margin-bottom: 12rpx;
      }
      
      .package-desc {
        font-size: 28rpx;
        color: $text-secondary;
        line-height: 1.5;
      }
    }
    
    .package-price {
      text-align: right;
      color: $accent;
      
      .price-symbol {
        font-size: 32rpx;
        font-weight: bold;
      }
      
      .price-num {
        font-size: 64rpx;
        font-weight: bold;
      }
      
      .price-unit {
        font-size: 28rpx;
        color: $text-secondary;
      }
    }
    
    .check-icon {
      position: absolute;
      top: -20rpx;
      right: -20rpx;
      width: 48rpx;
      height: 48rpx;
      background: $accent;
      color: white;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 28rpx;
      font-weight: bold;
      box-shadow: 0 4rpx 12rpx rgba(224, 123, 57, 0.3);
    }
  }
}

.loading-state {
  text-align: center;
  padding: 40rpx;
  color: #999;
}

.bottom-action {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  padding: 24rpx 32rpx;
  border-top: 2rpx solid #EEE;
  z-index: 100;
  
  .action-buttons {
    display: flex;
    gap: 24rpx;
    
    button {
      flex: 1;
      height: 100rpx;
      min-width: 0;
      box-sizing: border-box;
      padding: 0;
      margin: 0;
      border-radius: 50rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 32rpx;
      font-weight: bold;
      white-space: nowrap;

      &::after {
        border: none;
      }
    }

    .btn-share {
      background: #F0F5F3;
      color: $primary;

      .btn-icon {
        margin-right: 8rpx;
        font-size: 32rpx;
      }
    }
    
    .btn-pay {
      background: linear-gradient(135deg, $accent 0%, #F5A66B 100%);
      color: white;
      box-shadow: 0 8rpx 24rpx rgba(224, 123, 57, 0.3);
      
      &[disabled] {
        opacity: 0.6;
        box-shadow: none;
      }
    }
  }
}

/* 支付弹窗 */
.payment-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 999;
  visibility: hidden;
  opacity: 0;
  transition: all 0.3s ease;
  
  &.show {
    visibility: visible;
    opacity: 1;
    
    .modal-content {
      transform: translateY(0);
    }
  }
  
  .modal-content {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    background: white;
    border-radius: 40rpx 40rpx 0 0;
    padding: 40rpx 32rpx;
    padding-bottom: calc(40rpx + constant(safe-area-inset-bottom));
    padding-bottom: calc(40rpx + env(safe-area-inset-bottom));
    transform: translateY(100%);
    transition: transform 0.3s ease;
    
    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 40rpx;
      
      .modal-title {
        font-size: 40rpx;
        font-weight: bold;
      }
      
      .close-btn {
        font-size: 60rpx;
        color: #999;
        line-height: 1;
        padding: 0 20rpx;
      }
    }
    
    .payment-methods {
      .method-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 32rpx;
        background: #F8F9FA;
        border-radius: 20rpx;
        margin-bottom: 24rpx;
        
        .method-left {
          display: flex;
          align-items: center;
          
          .method-icon {
            font-size: 48rpx;
            margin-right: 24rpx;
          }
          
          .method-name {
            font-size: 36rpx;
            font-weight: 500;
          }
        }
        
        .arrow {
          font-size: 32rpx;
          color: #CCC;
        }
      }
    }
  }
}

.touchable {
  &:active {
    transform: scale(0.98);
    opacity: 0.9;
  }
}

.safe-bottom {
  padding-bottom: calc(24rpx + constant(safe-area-inset-bottom));
  padding-bottom: calc(24rpx + env(safe-area-inset-bottom));
}
</style>
