<template>
  <view class="groups-page">
    <!-- 搜索栏 -->
    <view class="search-bar">
      <view class="search-input" @click="handleSearch">
        <text class="search-icon">🔍</text>
        <text class="search-placeholder">搜索小组</text>
      </view>
    </view>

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
      </view>
    </view>

    <!-- 小组列表 -->
    <scroll-view
      class="group-list"
      scroll-y
      @scrolltolower="loadMore"
      refresher-enabled
      :refresher-triggered="refreshing"
      @refresherrefresh="onRefresh"
    >
      <view
        v-for="group in groups"
        :key="group.id"
        class="group-card"
        @click="goToDetail(group.id)"
      >
        <image
          class="group-cover"
          :src="group.coverImage || 'https://picsum.photos/200/200?random=group'"
          mode="aspectFill"
        ></image>
        <view class="group-info">
          <text class="group-name">{{ group.name }}</text>
          <text class="group-desc">{{ group.description || '暂无简介' }}</text>
          <view class="group-meta">
            <text class="meta-item">👥 {{ group.memberCount }}人</text>
            <text v-if="group.city" class="meta-item">📍 {{ group.city }}</text>
          </view>
          <view v-if="group.tags && group.tags.length > 0" class="group-tags">
            <text
              v-for="tag in group.tags.slice(0, 3)"
              :key="tag"
              class="tag"
            >
              #{{ tag }}
            </text>
          </view>
          <view class="group-footer">
            <view
              class="join-btn"
              :class="{ joined: group.isJoined }"
              @click.stop="handleJoin(group)"
            >
              {{ group.isJoined ? '已加入' : '加入小组' }}
            </view>
          </view>
        </view>
      </view>

      <!-- 加载状态 -->
      <view v-if="loading" class="loading-more">
        <text class="loading-text">加载中...</text>
      </view>
      <view v-if="!hasMore && groups.length > 0" class="no-more">
        <text class="no-more-text">没有更多了</text>
      </view>

      <!-- 空状态 -->
      <view v-if="groups.length === 0 && !loading" class="empty-state">
        <text class="empty-icon">👥</text>
        <text class="empty-text">{{ emptyText }}</text>
        <text class="empty-hint">{{ emptyHint }}</text>
      </view>
    </scroll-view>
  </view>
</template>

<script>
import api from '@/common/api.js';

export default {
  data() {
    return {
      tabs: [
        { label: '推荐', value: 'recommend' },
        { label: '附近', value: 'nearby' },
        { label: '我的', value: 'mine' },
      ],
      currentTab: 'recommend',
      groups: [],
      page: 1,
      pageSize: 10,
      total: 0,
      loading: false,
      refreshing: false,
      hasMore: true,
      keyword: '',
    };
  },

  computed: {
    emptyText() {
      if (this.currentTab === 'mine') return '您还没有加入任何小组';
      if (this.keyword) return '未找到相关小组';
      return '暂无推荐小组';
    },
    emptyHint() {
      if (this.currentTab === 'mine') return '去发现感兴趣的小组吧';
      return '敬请期待';
    },
  },

  onLoad() {
    this.loadGroups();
  },

  methods: {
    switchTab(tab) {
      if (this.currentTab === tab) return;
      this.currentTab = tab;
      this.page = 1;
      this.groups = [];
      this.hasMore = true;
      this.loadGroups();
    },

    async loadGroups() {
      if (this.loading) return;
      this.loading = true;

      try {
        const params = {
          tab: this.currentTab,
          page: this.page,
          pageSize: this.pageSize,
        };
        if (this.keyword) params.keyword = this.keyword;

        const res = await api.social.groups.list(params);
        const data = res.data || {};
        const list = data.list || [];

        if (this.page === 1) {
          this.groups = list;
        } else {
          this.groups = [...this.groups, ...list];
        }

        this.total = data.total || 0;
        this.hasMore = this.groups.length < this.total;
      } catch (err) {
        console.error('加载小组失败:', err);
        if (this.page === 1) {
          this.groups = [];
        }
      } finally {
        this.loading = false;
        this.refreshing = false;
      }
    },

    loadMore() {
      if (!this.hasMore || this.loading) return;
      this.page++;
      this.loadGroups();
    },

    onRefresh() {
      this.refreshing = true;
      this.page = 1;
      this.hasMore = true;
      this.loadGroups();
    },

    handleSearch() {
      uni.showToast({
        title: '搜索功能开发中',
        icon: 'none',
      });
    },

    goToDetail(id) {
      uni.navigateTo({
        url: `/pages/social/group-detail?id=${id}`,
      });
    },

    async handleJoin(group) {
      if (group.isJoined) {
        uni.navigateTo({
          url: `/pages/social/group-detail?id=${group.id}`,
        });
        return;
      }

      const token = uni.getStorageSync('token');
      if (!token) {
        uni.showToast({
          title: '请先登录',
          icon: 'none',
        });
        uni.navigateTo({
          url: '/pages/login/login',
        });
        return;
      }

      try {
        const res = await api.social.groups.join(group.id, {
          applyReason: group.needApprove ? '希望加入小组' : undefined,
        });
        uni.showToast({
          title: res.message || '加入成功',
          icon: 'success',
        });
        if (res.data?.status === 1) {
          group.isJoined = true;
        }
      } catch (err) {
        console.error('加入失败:', err);
      }
    },
  },
};
</script>

<style lang="scss" scoped>
.groups-page {
  min-height: 100vh;
  background: #F7F8FA;
  padding-bottom: 120rpx;
}

.search-bar {
  padding: 24rpx 32rpx;
  background: #FFFFFF;

  .search-input {
    display: flex;
    align-items: center;
    height: 72rpx;
    padding: 0 24rpx;
    background: #F5F5F5;
    border-radius: 36rpx;

    .search-icon {
      font-size: 32rpx;
      margin-right: 16rpx;
    }

    .search-placeholder {
      font-size: 28rpx;
      color: #999999;
    }
  }
}

.tab-bar {
  display: flex;
  background: #FFFFFF;
  padding: 0 32rpx;
  border-bottom: 1rpx solid #F2F3F5;

  .tab-item {
    flex: 1;
    text-align: center;
    padding: 28rpx 0;
    font-size: 30rpx;
    color: #666666;

    &.active {
      color: #2D7FF9;
      font-weight: 600;
      border-bottom: 4rpx solid #2D7FF9;
      margin-bottom: -1rpx;
    }
  }
}

.group-list {
  height: calc(100vh - 280rpx);
  padding: 24rpx 32rpx;
}

.group-card {
  background: #FFFFFF;
  border-radius: 16rpx;
  overflow: hidden;
  margin-bottom: 24rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
  display: flex;

  .group-cover {
    width: 200rpx;
    height: 200rpx;
    flex-shrink: 0;
    background: #E8E8E8;
  }

  .group-info {
    flex: 1;
    padding: 24rpx;
    display: flex;
    flex-direction: column;
    justify-content: space-between;

    .group-name {
      font-size: 34rpx;
      font-weight: 600;
      color: #333333;
      margin-bottom: 8rpx;
    }

    .group-desc {
      font-size: 26rpx;
      color: #666666;
      overflow: hidden;
      text-overflow: ellipsis;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      margin-bottom: 12rpx;
    }

    .group-meta {
      display: flex;
      gap: 24rpx;
      margin-bottom: 12rpx;

      .meta-item {
        font-size: 24rpx;
        color: #999999;
      }
    }

    .group-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 8rpx;
      margin-bottom: 12rpx;

      .tag {
        font-size: 22rpx;
        color: #2D7FF9;
        background: #E8F3FF;
        padding: 4rpx 12rpx;
        border-radius: 8rpx;
      }
    }

    .group-footer {
      display: flex;
      justify-content: flex-end;

      .join-btn {
        padding: 12rpx 32rpx;
        font-size: 26rpx;
        color: #FFFFFF;
        background: #2D7FF9;
        border-radius: 32rpx;

        &.joined {
          background: #E8E8E8;
          color: #999999;
        }
      }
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
  padding: 120rpx 0;

  .empty-icon {
    font-size: 128rpx;
    margin-bottom: 32rpx;
  }

  .empty-text {
    font-size: 36rpx;
    color: #666666;
    margin-bottom: 16rpx;
  }

  .empty-hint {
    font-size: 28rpx;
    color: #999999;
  }
}
</style>
