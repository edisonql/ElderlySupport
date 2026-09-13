<template>
  <view class="friends-page">
    <!-- 搜索栏 -->
    <view class="search-bar">
      <input
        class="search-input"
        v-model="keyword"
        placeholder="输入手机号或昵称搜索用户"
        confirm-type="search"
        @confirm="handleSearch"
      />
      <text v-if="searching" class="search-cancel" @click="clearSearch">取消</text>
    </view>

    <!-- 搜索结果 -->
    <view v-if="searching" class="search-results">
      <view
        v-for="user in searchResults"
        :key="user.id"
        class="user-card"
      >
        <image
          class="user-avatar"
          :src="user.avatar || '/static/avatar-default.png'"
          mode="aspectFill"
        ></image>
        <view class="user-info">
          <text class="user-name">{{ user.nickname || '未设置昵称' }}</text>
          <text class="user-phone">{{ maskPhone(user.phone) }}</text>
        </view>
        <view class="user-action">
          <view
            v-if="user.friendStatus === 1"
            class="action-btn disabled"
            @click="goChat(user.id)"
          >私信</view>
          <view
            v-else-if="user.friendStatus === 0"
            class="action-btn disabled"
          >已申请</view>
          <view
            v-else-if="user.friendStatus === 2 || user.friendStatus === 3"
            class="action-btn primary"
            @click="sendRequest(user)"
          >重新添加</view>
          <view
            v-else
            class="action-btn primary"
            @click="sendRequest(user)"
          >添加好友</view>
        </view>
      </view>
      <view v-if="searchResults.length === 0 && searched" class="empty-state">
        <text class="empty-icon">🔍</text>
        <text class="empty-text">未找到相关用户</text>
      </view>
    </view>

    <!-- 搜索关闭时显示 Tab 内容 -->
    <template v-else>
      <!-- Tab 切换 -->
      <view class="tab-bar">
        <view
          v-for="tab in tabs"
          :key="tab.value"
          class="tab-item"
          :class="{ active: currentTab === tab.value }"
          @click="switchTab(tab.value)"
        >
          {{ tab.label }}
          <text v-if="tab.value === 'requests' && pendingCount > 0" class="badge">{{ pendingCount }}</text>
        </view>
      </view>

      <!-- 好友列表 -->
      <scroll-view
        v-if="currentTab === 'friends'"
        class="friend-list"
        scroll-y
        @scrolltolower="loadMore"
        refresher-enabled
        :refresher-triggered="refreshing"
        @refresherrefresh="onRefresh"
      >
        <view
          v-for="friend in friends"
          :key="friend.friendId"
          class="friend-card"
        >
          <image
            class="friend-avatar"
            :src="friend.avatar || '/static/avatar-default.png'"
            mode="aspectFill"
          ></image>
          <view class="friend-info" @click="goChat(friend.friendId)">
            <text class="friend-name">{{ friend.nickname || '未设置昵称' }}</text>
            <text class="friend-phone">{{ maskPhone(friend.phone) }}</text>
          </view>
          <view class="friend-actions">
            <view class="chat-btn" @click="goChat(friend.friendId)">私信</view>
            <view class="remove-btn" @click="removeFriend(friend)">删除</view>
          </view>
        </view>

        <view v-if="loading" class="loading-more">
          <text class="loading-text">加载中...</text>
        </view>
        <view v-if="!hasMore && friends.length > 0" class="no-more">
          <text class="no-more-text">没有更多了</text>
        </view>

        <view v-if="friends.length === 0 && !loading" class="empty-state">
          <text class="empty-icon">👥</text>
          <text class="empty-text">还没有好友</text>
          <text class="empty-hint">在顶部搜索手机号或昵称添加好友吧</text>
        </view>
      </scroll-view>

      <!-- 好友申请列表 -->
      <scroll-view
        v-else
        class="friend-list"
        scroll-y
        refresher-enabled
        :refresher-triggered="refreshing"
        @refresherrefresh="onRefresh"
      >
        <view
          v-for="req in requests"
          :key="req.id"
          class="request-card"
        >
          <image
            class="friend-avatar"
            :src="req.avatar || '/static/avatar-default.png'"
            mode="aspectFill"
          ></image>
          <view class="friend-info">
            <text class="friend-name">{{ req.nickname || '未设置昵称' }}</text>
            <text v-if="req.applyMessage" class="apply-message">{{ req.applyMessage }}</text>
            <text class="apply-time">{{ formatRelativeTime(req.createdAt) }}</text>
          </view>
          <view class="request-actions">
            <view class="approve-btn" @click="approve(req)">同意</view>
            <view class="reject-btn" @click="reject(req)">拒绝</view>
          </view>
        </view>

        <view v-if="requests.length === 0 && !loading" class="empty-state">
          <text class="empty-icon">📩</text>
          <text class="empty-text">暂无好友申请</text>
        </view>
      </scroll-view>
    </template>
  </view>
</template>

<script>
import api from '@/common/api.js';
import { formatRelativeTime } from '@/common/utils.js';

export default {
  data() {
    return {
      tabs: [
        { label: '我的好友', value: 'friends' },
        { label: '好友申请', value: 'requests' },
      ],
      currentTab: 'friends',
      keyword: '',
      searching: false,
      searched: false,
      searchResults: [],
      friends: [],
      requests: [],
      page: 1,
      pageSize: 20,
      total: 0,
      loading: false,
      refreshing: false,
      hasMore: true,
      pendingCount: 0,
    };
  },

  onShow() {
    this.loadFriends();
    this.loadRequests();
    this.loadUnread();
  },

  onPullDownRefresh() {
    this.onRefresh();
  },

  methods: {
    formatRelativeTime,

    async loadFriends() {
      if (this.loading) return;
      this.loading = true;
      try {
        const res = await api.social.friends.list({
          page: this.page,
          pageSize: this.pageSize,
        });
        const data = res.data || {};
        const list = data.list || [];
        this.friends = this.page === 1 ? list : [...this.friends, ...list];
        this.total = data.total || 0;
        this.hasMore = this.friends.length < this.total;
      } catch (err) {
        console.error('加载好友列表失败:', err);
      } finally {
        this.loading = false;
        this.refreshing = false;
      }
    },

    async loadRequests() {
      try {
        const res = await api.social.friends.requests();
        this.requests = res.data || [];
      } catch (err) {
        console.error('加载好友申请失败:', err);
      }
    },

    async loadUnread() {
      try {
        const res = await api.social.friends.listUnread();
        const data = res.data || {};
        this.pendingCount = data.pendingRequests || 0;
      } catch (err) {
        console.error('加载未读数失败:', err);
      }
    },

    switchTab(tab) {
      if (this.currentTab === tab) return;
      this.currentTab = tab;
      if (tab === 'friends') {
        this.page = 1;
        this.friends = [];
        this.hasMore = true;
        this.loadFriends();
      } else {
        this.loadRequests();
      }
    },

    loadMore() {
      if (!this.hasMore || this.loading) return;
      this.page++;
      this.loadFriends();
    },

    onRefresh() {
      this.refreshing = true;
      this.page = 1;
      this.hasMore = true;
      this.friends = [];
      this.loadFriends();
      this.loadRequests();
      this.loadUnread();
    },

    async handleSearch() {
      const kw = (this.keyword || '').trim();
      if (!kw) {
        uni.showToast({ title: '请输入手机号或昵称', icon: 'none' });
        return;
      }
      this.searching = true;
      this.searched = true;
      try {
        const res = await api.social.friends.search(kw);
        this.searchResults = res.data || [];
      } catch (err) {
        this.searchResults = [];
      }
    },

    clearSearch() {
      this.keyword = '';
      this.searching = false;
      this.searched = false;
      this.searchResults = [];
    },

    async sendRequest(user) {
      const token = uni.getStorageSync('token');
      if (!token) {
        uni.showToast({ title: '请先登录', icon: 'none' });
        uni.navigateTo({ url: '/pages/login/login' });
        return;
      }
      try {
        await api.social.friends.request({
          friendId: user.id,
          applyMessage: '希望成为好友',
        });
        uni.showToast({ title: '申请已发送', icon: 'success' });
        user.friendStatus = 0;
      } catch (err) {
        console.error('发送申请失败:', err);
      }
    },

    async approve(req) {
      try {
        const res = await api.social.friends.approve(req.id);
        uni.showToast({ title: res.message || '已添加', icon: 'success' });
        this.requests = this.requests.filter((r) => r.id !== req.id);
        this.pendingCount = Math.max(0, this.pendingCount - 1);
        this.loadFriends();
      } catch (err) {
        console.error('同意申请失败:', err);
      }
    },

    async reject(req) {
      try {
        const res = await api.social.friends.reject(req.id);
        uni.showToast({ title: res.message || '已拒绝', icon: 'none' });
        this.requests = this.requests.filter((r) => r.id !== req.id);
        this.pendingCount = Math.max(0, this.pendingCount - 1);
      } catch (err) {
        console.error('拒绝申请失败:', err);
      }
    },

    removeFriend(friend) {
      uni.showModal({
        title: '删除好友',
        content: `确定要删除好友「${friend.nickname || ''}」吗？`,
        confirmText: '删除',
        confirmColor: '#E64340',
        success: async (res) => {
          if (!res.confirm) return;
          try {
            await api.social.friends.remove(friend.friendId);
            uni.showToast({ title: '已删除', icon: 'success' });
            this.friends = this.friends.filter((f) => f.friendId !== friend.friendId);
          } catch (err) {
            console.error('删除好友失败:', err);
          }
        },
      });
    },

    goChat(friendId) {
      uni.navigateTo({
        url: `/pages/social/chat?friendId=${friendId}`,
      });
    },

    maskPhone(phone) {
      if (!phone || phone.length < 7) return phone || '';
      return `${phone.slice(0, 3)}****${phone.slice(-4)}`;
    },
  },
};
</script>

<style lang="scss" scoped>
.friends-page {
  min-height: 100vh;
  background: #F7F8FA;
  padding-bottom: 120rpx;
}

.search-bar {
  display: flex;
  align-items: center;
  padding: 24rpx 32rpx;
  background: #FFFFFF;

  .search-input {
    flex: 1;
    height: 72rpx;
    padding: 0 24rpx;
    background: #F5F5F5;
    border-radius: 36rpx;
    font-size: 28rpx;
    color: #333333;
  }

  .search-input::placeholder {
    color: #999999;
  }

  .search-cancel {
    margin-left: 24rpx;
    font-size: 28rpx;
    color: #2D5A4A;
  }
}

.search-results {
  padding: 24rpx 32rpx;
}

.tab-bar {
  display: flex;
  background: #FFFFFF;
  padding: 0 32rpx;
  border-bottom: 1rpx solid #F2F3F5;

  .tab-item {
    position: relative;
    flex: 1;
    text-align: center;
    padding: 28rpx 0;
    font-size: 30rpx;
    color: #666666;

    &.active {
      color: #2D5A4A;
      font-weight: 600;
      border-bottom: 4rpx solid #2D5A4A;
      margin-bottom: -1rpx;
    }

    .badge {
      position: absolute;
      top: 16rpx;
      right: 40rpx;
      min-width: 32rpx;
      height: 32rpx;
      padding: 0 8rpx;
      border-radius: 16rpx;
      background: #E64340;
      color: #FFFFFF;
      font-size: 22rpx;
      line-height: 32rpx;
      text-align: center;
    }
  }
}

.friend-list {
  height: calc(100vh - 320rpx);
  padding: 24rpx 32rpx;
}

.user-card,
.friend-card,
.request-card {
  display: flex;
  align-items: center;
  background: #FFFFFF;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
}

.friend-avatar,
.user-avatar {
  width: 88rpx;
  height: 88rpx;
  border-radius: 50%;
  margin-right: 20rpx;
  background: #F0F0F0;
  flex-shrink: 0;
}

.friend-info,
.user-info {
  flex: 1;
  overflow: hidden;

  .friend-name,
  .user-name {
    display: block;
    font-size: 32rpx;
    font-weight: 500;
    color: #333333;
    margin-bottom: 8rpx;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .friend-phone,
  .user-phone {
    display: block;
    font-size: 24rpx;
    color: #999999;
  }

  .apply-message {
    display: block;
    font-size: 26rpx;
    color: #666666;
    margin-bottom: 6rpx;
  }

  .apply-time {
    display: block;
    font-size: 22rpx;
    color: #BBBBBB;
  }
}

.friend-actions,
.request-actions,
.user-action {
  display: flex;
  align-items: center;
  gap: 16rpx;
  flex-shrink: 0;

  .chat-btn {
    padding: 12rpx 28rpx;
    font-size: 26rpx;
    color: #2D5A4A;
    border: 1rpx solid #2D5A4A;
    border-radius: 32rpx;
  }

  .remove-btn {
    padding: 12rpx 28rpx;
    font-size: 26rpx;
    color: #E64340;
    border: 1rpx solid #E64340;
    border-radius: 32rpx;
  }

  .approve-btn {
    padding: 12rpx 28rpx;
    font-size: 26rpx;
    color: #FFFFFF;
    background: #2D5A4A;
    border-radius: 32rpx;
  }

  .reject-btn {
    padding: 12rpx 28rpx;
    font-size: 26rpx;
    color: #666666;
    background: #F5F5F5;
    border-radius: 32rpx;
  }

  .action-btn {
    padding: 12rpx 28rpx;
    font-size: 26rpx;
    border-radius: 32rpx;

    &.primary {
      color: #FFFFFF;
      background: #2D5A4A;
    }

    &.disabled {
      color: #999999;
      background: #F5F5F5;
    }
  }
}

.loading-more,
.no-more {
  padding: 32rpx 0;
  text-align: center;

  .loading-text,
  .no-more-text {
    font-size: 28rpx;
    color: #999999;
  }
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 100rpx 0;

  .empty-icon {
    font-size: 128rpx;
    margin-bottom: 32rpx;
  }

  .empty-text {
    font-size: 32rpx;
    color: #666666;
    margin-bottom: 16rpx;
  }

  .empty-hint {
    font-size: 26rpx;
    color: #999999;
  }
}
</style>
