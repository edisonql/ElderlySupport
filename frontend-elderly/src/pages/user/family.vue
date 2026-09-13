<template>
  <view class="family-page">
    <!-- 家人列表 -->
    <view v-if="members.length > 0" class="member-list">
      <view
        v-for="member in members"
        :key="member.id"
        class="member-card"
      >
        <image
          class="member-avatar"
          :src="member.family.avatar || '/static/avatar-default.png'"
          mode="aspectFill"
        ></image>
        <view class="member-info">
          <text class="member-name">{{ member.family.nickname }}</text>
          <text class="member-phone">{{ formatPhone(member.family.phone) }}</text>
          <view class="member-tags">
            <text class="tag relation-tag">{{ member.relation }}</text>
            <text v-if="member.isEmergency" class="tag emergency-tag">紧急联系人</text>
          </view>
        </view>
        <view class="member-actions">
          <text class="action-btn delete-btn" @click="removeMember(member)">删除</text>
        </view>
      </view>
    </view>

    <view v-else class="empty-section">
      <text class="empty-icon">👨‍👩‍👧</text>
      <text class="empty-text">暂无关联家人</text>
      <text class="empty-hint">添加家人，一起关注健康</text>
    </view>

    <!-- 添加家人 -->
    <view class="add-section">
      <view class="section-title">添加家人</view>
      <view class="add-form">
        <view class="form-item">
          <text class="item-label">手机号</text>
          <input
            class="item-input"
            v-model="form.phone"
            placeholder="请输入家人手机号"
            maxlength="11"
            type="number"
            placeholder-class="placeholder"
          />
        </view>
        <view class="form-item">
          <text class="item-label">关系</text>
          <input
            class="item-input"
            v-model="form.relation"
            placeholder="如：儿子、女儿、老伴"
            maxlength="10"
            placeholder-class="placeholder"
          />
        </view>
        <view class="form-item checkbox-item" @click="form.isEmergency = !form.isEmergency">
          <text class="item-label">设为紧急联系人</text>
          <text class="checkbox" :class="{ checked: form.isEmergency }">✓</text>
        </view>
        <button class="add-btn" @click="addMember">添加家人</button>
      </view>
    </view>
  </view>
</template>

<script>
import api from '@/common/api.js';
import { showSuccess, showError, showLoading, hideLoading } from '@/common/utils.js';

export default {
  data() {
    return {
      members: [],
      form: {
        phone: '',
        relation: '',
        isEmergency: false,
      },
    };
  },

  onShow() {
    this.loadMembers();
  },

  methods: {
    async loadMembers() {
      try {
        const res = await api.user.family();
        this.members = res.data || [];
      } catch (err) {
        console.error('加载家人列表失败:', err);
      }
    },

    formatPhone(phone) {
      if (!phone) return '';
      return phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2');
    },

    async addMember() {
      if (!this.form.phone) {
        showError('请输入家人手机号');
        return;
      }
      if (!/^1[3-9]\d{9}$/.test(this.form.phone)) {
        showError('手机号格式不正确');
        return;
      }
      try {
        showLoading('添加中...');
        await api.user.addFamily({
          phone: this.form.phone,
          relation: this.form.relation || undefined,
          isEmergency: this.form.isEmergency || undefined,
        });
        hideLoading();
        showSuccess('添加成功');
        this.form = { phone: '', relation: '', isEmergency: false };
        this.loadMembers();
      } catch (err) {
        hideLoading();
        console.error('添加家人失败:', err);
      }
    },

    removeMember(member) {
      uni.showModal({
        title: '确认删除',
        content: `确定要解除与 ${member.family.nickname} 的家人关联吗？`,
        success: async (res) => {
          if (res.confirm) {
            try {
              await api.user.removeFamily(member.id);
              showSuccess('已解除关联');
              this.loadMembers();
            } catch (err) {
              console.error('删除家人失败:', err);
            }
          }
        },
      });
    },
  },
};
</script>

<style lang="scss" scoped>
.family-page {
  min-height: 100vh;
  background: #FBF8F4;
  padding: 32rpx;
  padding-bottom: 120rpx;
}

.member-list {
  margin-bottom: 32rpx;

  .member-card {
    display: flex;
    align-items: center;
    background: #FFFFFF;
    border-radius: 24rpx;
    padding: 28rpx;
    margin-bottom: 20rpx;
    box-shadow: 0 6rpx 20rpx rgba(45, 90, 74, 0.05);

    .member-avatar {
      width: 88rpx;
      height: 88rpx;
      border-radius: 50%;
      margin-right: 24rpx;
      background: #F0F0F0;
    }

    .member-info {
      flex: 1;

      .member-name {
        display: block;
        font-size: 34rpx;
        font-weight: 600;
        color: #1A1A1A;
        margin-bottom: 6rpx;
      }

      .member-phone {
        display: block;
        font-size: 26rpx;
        color: #6B6B6B;
        margin-bottom: 12rpx;
      }

      .member-tags {
        display: flex;
        gap: 12rpx;

        .tag {
          padding: 4rpx 16rpx;
          font-size: 22rpx;
          border-radius: 20rpx;

          &.relation-tag {
            color: #2D5A4A;
            background: rgba(45, 90, 74, 0.1);
          }

          &.emergency-tag {
            color: #D64545;
            background: rgba(214, 69, 69, 0.1);
          }
        }
      }
    }

    .member-actions {
      .delete-btn {
        font-size: 28rpx;
        color: #D64545;
        padding: 12rpx 20rpx;
      }
    }
  }
}

.empty-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 80rpx 0;

  .empty-icon {
    font-size: 96rpx;
    margin-bottom: 24rpx;
  }
  .empty-text {
    font-size: 32rpx;
    color: #666666;
    margin-bottom: 12rpx;
  }
  .empty-hint {
    font-size: 28rpx;
    color: #999999;
  }
}

.add-section {
  background: #FFFFFF;
  border-radius: 24rpx;
  padding: 32rpx;
  box-shadow: 0 6rpx 20rpx rgba(45, 90, 74, 0.05);

  .section-title {
    font-size: 36rpx;
    font-weight: 600;
    color: #1A1A1A;
    margin-bottom: 24rpx;
  }

  .form-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 24rpx 0;
    border-bottom: 2rpx solid #F0E8DE;

    .item-label {
      font-size: 30rpx;
      color: #333333;
    }

    .item-input {
      flex: 1;
      text-align: right;
      font-size: 30rpx;
      color: #333333;
    }

    &.checkbox-item {
      .checkbox {
        width: 40rpx;
        height: 40rpx;
        border: 2rpx solid #DCDCDC;
        border-radius: 8rpx;
        text-align: center;
        line-height: 40rpx;
        font-size: 28rpx;
        color: transparent;

        &.checked {
          background: #2D5A4A;
          border-color: #2D5A4A;
          color: #FFFFFF;
        }
      }
    }
  }

  .add-btn {
    width: 100%;
    height: 80rpx;
    line-height: 80rpx;
    text-align: center;
    font-size: 32rpx;
    font-weight: 600;
    color: #FFFFFF;
    background: #2D5A4A;
    border-radius: 40rpx;
    border: none;
    margin-top: 32rpx;
  }
}

.placeholder {
  color: #999999;
}
</style>