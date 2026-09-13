<template>
  <view class="detail-page">
    <scroll-view class="content-scroll" scroll-y>
      <!-- 封面 -->
      <view class="cover-section">
        <image
          class="cover-image"
          :src="group.coverImage || ''"
          mode="aspectFill"
        ></image>
        <view class="cover-overlay">
          <text class="group-name">{{ group.name }}</text>
          <text class="group-desc">{{ group.description || '暂无简介' }}</text>
          <view class="group-meta">
            <text class="meta-item">👥 {{ group.memberCount }}人</text>
            <text v-if="group.address" class="meta-item">📍 {{ group.address }}</text>
          </view>
        </view>
      </view>

      <!-- 操作按钮 -->
      <view class="action-buttons">
        <view
          class="action-btn primary"
          :class="{ disabled: group.isJoined }"
          @click="handleJoin"
        >
          {{ group.isJoined ? '已加入' : '加入小组' }}
        </view>
        <view class="action-btn secondary" @click="handleMessage">
          私信组长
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

      <!-- 动态 Tab -->
      <view v-show="currentTab === 'posts'" class="tab-content">
        <view v-if="group.isJoined" class="publish-bar" @click="showPublishModal">
          <text class="publish-placeholder">分享新鲜事...</text>
        </view>
        <view v-if="posts.length > 0" class="post-list">
          <view
            v-for="post in posts"
            :key="post.id"
            class="post-card"
          >
            <view class="post-header">
              <image
                class="avatar"
                :src="post.author?.avatar || '/static/avatar-default.png'"
                mode="aspectFill"
              ></image>
              <view class="user-info">
                <text class="username">{{ post.author?.nickname }}</text>
                <text class="time">{{ formatTime(post.createdAt) }}</text>
              </view>
            </view>
            <text class="post-content">{{ post.content }}</text>
            <view v-if="post.images && post.images.length > 0" class="post-images">
              <image
                v-for="(img, idx) in post.images.slice(0, 3)"
                :key="idx"
                class="post-image"
                :src="img"
                mode="aspectFill"
              ></image>
            </view>
            <view class="post-actions">
              <view class="action-item" @click="likePost(post)">
                <text class="icon">❤️</text>
                <text class="count">{{ post.likeCount || 0 }}</text>
              </view>
              <view class="action-item">
                <text class="icon">💬</text>
                <text class="count">{{ post.commentCount || 0 }}</text>
              </view>
            </view>
          </view>
        </view>
        <view v-else class="empty-tab">
          <text class="empty-icon">📝</text>
          <text class="empty-text">暂无小组动态</text>
          <text v-if="group.isJoined" class="empty-hint">快来发布第一条动态吧</text>
        </view>
      </view>

      <!-- 活动 Tab -->
      <view v-show="currentTab === 'activities'" class="tab-content">
        <view v-if="activities.length > 0" class="activity-list">
          <view
            v-for="act in activities"
            :key="act.id"
            class="activity-card"
            @click="goToActivity(act.id)"
          >
            <text class="activity-title">{{ act.title }}</text>
            <view class="activity-meta">
              <text class="meta-item">⏰ {{ formatActivityTime(act.startTime) }}</text>
              <text class="meta-item">📍 {{ act.location }}</text>
            </view>
            <view class="activity-footer">
              <text class="participants">👥 已报名 {{ act.participantCount }}人</text>
              <view class="join-btn" @click.stop="joinActivity(act)">
                {{ act.isJoined ? '已报名' : '我要报名' }}
              </view>
            </view>
          </view>
        </view>
        <view v-else class="empty-tab">
          <text class="empty-icon">🎉</text>
          <text class="empty-text">暂无活动</text>
          <text class="empty-hint">敬请期待</text>
        </view>
      </view>

      <!-- 成员 Tab -->
      <view v-show="currentTab === 'members'" class="tab-content">
        <view v-if="members.length > 0" class="member-list">
          <view
            v-for="member in members"
            :key="member.id"
            class="member-card"
          >
            <image
              class="member-avatar"
              :src="member.avatar || '/static/avatar-default.png'"
              mode="aspectFill"
            ></image>
            <view class="member-info">
              <text class="member-name">{{ member.nickname }}</text>
              <text class="member-time">加入于 {{ formatDate(member.joinedAt) }}</text>
            </view>
            <view class="member-role" :class="`role-${member.role}`">
              <text>{{ member.roleLabel }}</text>
            </view>
          </view>
        </view>
        <view v-else class="empty-tab">
          <text class="empty-icon">👥</text>
          <text class="empty-text">暂无成员</text>
        </view>
      </view>
    </scroll-view>

    <!-- 发布动态弹窗 -->
    <view v-if="showPostModal" class="post-modal" @click="hidePublishModal">
      <view class="modal-content" @click.stop>
        <view class="modal-header">
          <text class="modal-title">发布动态</text>
          <text class="modal-close" @click="hidePublishModal">✕</text>
        </view>
        <textarea
          v-model="postContent"
          class="post-textarea"
          placeholder="分享新鲜事..."
          maxlength="2000"
        />
        <view class="modal-footer">
          <view class="publish-btn" @click="submitPost">
            发布
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import api from '@/common/api.js';
import { formatRelativeTime } from '@/common/utils.js';

export default {
  data() {
    return {
      groupId: '',
      group: {},
      tabs: [
        { label: '动态', value: 'posts' },
        { label: '活动', value: 'activities' },
        { label: '成员', value: 'members' },
      ],
      currentTab: 'posts',
      posts: [],
      activities: [],
      members: [],
      showPostModal: false,
      postContent: '',
    };
  },

  onLoad(options) {
    this.groupId = options.id || '';
    if (this.groupId) {
      this.loadDetail();
    }
  },

  methods: {
    async loadDetail() {
      try {
        const res = await api.social.groups.detail(this.groupId);
        this.group = res.data || {};
        this.activities = this.group.recentActivities || [];

        if (this.group.isJoined) {
          this.loadPosts();
        }
      } catch (err) {
        console.error('加载小组详情失败:', err);
        uni.showToast({
          title: '加载失败',
          icon: 'none',
        });
      }
    },

    async loadPosts() {
      try {
        const postsRes = await api.social.groups.posts.list(this.groupId, { page: 1, limit: 20 });
        if (postsRes?.data?.list) {
          this.posts = postsRes.data.list;
        }
      } catch (err) {
        this.posts = [];
      }
    },

    switchTab(tab) {
      this.currentTab = tab;
      if (tab === 'members' && this.members.length === 0) {
        this.loadMembers();
      }
    },

    formatTime(date) {
      return formatRelativeTime(date);
    },

    formatActivityTime(date) {
      if (!date) return '';
      const d = new Date(date);
      return `${d.getMonth() + 1}月${d.getDate()}日 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    },

    async loadMembers() {
      try {
        const res = await api.social.groups.members(this.groupId);
        this.members = res.data || [];
      } catch (err) {
        console.error('加载成员列表失败:', err);
      }
    },

    formatDate(date) {
      if (!date) return '';
      const d = new Date(date);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    },

    async handleJoin() {
      if (this.group.isJoined) return;

      const token = uni.getStorageSync('token');
      if (!token) {
        uni.showToast({ title: '请先登录', icon: 'none' });
        uni.navigateTo({ url: '/pages/login/login' });
        return;
      }

      try {
        const res = await api.social.groups.join(this.groupId, {
          applyReason: this.group.needApprove ? '希望加入小组' : undefined,
        });
        uni.showToast({
          title: res.message || '加入成功',
          icon: 'success',
        });
        if (res.data?.status === 1) {
          this.group.isJoined = true;
          this.loadPosts();
        }
      } catch (err) {
        console.error('加入失败:', err);
      }
    },

    handleMessage() {
      const creatorId = this.group.creator?.id;
      if (!creatorId) {
        uni.showToast({
          title: '暂无组长信息',
          icon: 'none',
        });
        return;
      }
      uni.navigateTo({
        url: `/pages/social/chat?friendId=${creatorId}`,
      });
    },

    goToActivity(id) {
      uni.navigateTo({
        url: `/pages/social/activity-detail?id=${id}`,
      });
    },

    async joinActivity(act) {
      if (act.isJoined) return;
      try {
        await api.social.activities.join(act.id);
        uni.showToast({ title: '报名成功', icon: 'success' });
        act.isJoined = true;
      } catch (err) {
        console.error('报名失败:', err);
      }
    },

    showPublishModal() {
      this.showPostModal = true;
      this.postContent = '';
    },

    hidePublishModal() {
      this.showPostModal = false;
      this.postContent = '';
    },

    async submitPost() {
      const content = (this.postContent || '').trim();
      if (!content) {
        uni.showToast({ title: '请输入内容', icon: 'none' });
        return;
      }
      try {
        await api.social.groups.posts.create(this.groupId, { content });
        uni.showToast({ title: '发布成功', icon: 'success' });
        this.hidePublishModal();
        this.loadPosts();
      } catch (err) {
        console.error('发布失败:', err);
      }
    },

    async likePost(post) {
      try {
        await api.social.groups.posts.like(this.groupId, post.id);
        post.likeCount = (post.likeCount || 0) + 1;
      } catch (err) {
        console.error('点赞失败:', err);
      }
    },
  },
};
</script>

<style lang="scss" scoped>
.detail-page {
  min-height: 100vh;
  background: #F7F8FA;
  padding-bottom: 120rpx;
}

.content-scroll {
  height: 100vh;
}

.cover-section {
  position: relative;
  height: 360rpx;
  background: #E8E8E8;

  .cover-image {
    width: 100%;
    height: 100%;
  }

  .cover-overlay {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    padding: 40rpx 32rpx 24rpx;
    background: linear-gradient(transparent, rgba(0, 0, 0, 0.6));
    color: #FFFFFF;

    .group-name {
      display: block;
      font-size: 40rpx;
      font-weight: 600;
      margin-bottom: 12rpx;
    }

    .group-desc {
      display: block;
      font-size: 28rpx;
      opacity: 0.9;
      margin-bottom: 16rpx;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .group-meta {
      display: flex;
      gap: 24rpx;

      .meta-item {
        font-size: 26rpx;
        opacity: 0.9;
      }
    }
  }
}

.action-buttons {
  display: flex;
  gap: 24rpx;
  padding: 24rpx 32rpx;
  background: #FFFFFF;

  .action-btn {
    flex: 1;
    text-align: center;
    padding: 24rpx 0;
    font-size: 30rpx;
    border-radius: 12rpx;

    &.primary {
      background: #2D5A4A;
      color: #FFFFFF;

      &.disabled {
        background: #E8E8E8;
        color: #999999;
      }
    }

    &.secondary {
      background: #F5F5F5;
      color: #666666;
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
      color: #2D5A4A;
      font-weight: 600;
      border-bottom: 4rpx solid #2D5A4A;
      margin-bottom: -1rpx;
    }
  }
}

.tab-content {
  padding: 24rpx 32rpx;
  min-height: 400rpx;
}

.publish-bar {
  background: #F5F5F5;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 24rpx;

  .publish-placeholder {
    font-size: 30rpx;
    color: #999999;
  }
}

.post-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: flex-end;
  z-index: 1000;

  .modal-content {
    width: 100%;
    max-height: 70vh;
    background: #FFFFFF;
    border-radius: 24rpx 24rpx 0 0;
    padding: 32rpx;

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 24rpx;

      .modal-title {
        font-size: 36rpx;
        font-weight: 600;
        color: #333333;
      }

      .modal-close {
        font-size: 40rpx;
        color: #999999;
      }
    }

    .post-textarea {
      width: 100%;
      min-height: 200rpx;
      padding: 20rpx;
      font-size: 30rpx;
      border: 1rpx solid #E8E8E8;
      border-radius: 12rpx;
      margin-bottom: 24rpx;
    }

    .modal-footer {
      .publish-btn {
        width: 100%;
        text-align: center;
        padding: 24rpx 0;
        font-size: 32rpx;
        color: #FFFFFF;
        background: #2D5A4A;
        border-radius: 12rpx;
      }
    }
  }
}

.post-list .post-card,
.activity-list .activity-card {
  background: #FFFFFF;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
}

.post-card {
  .post-header {
    display: flex;
    align-items: center;
    margin-bottom: 16rpx;

    .avatar {
      width: 72rpx;
      height: 72rpx;
      border-radius: 50%;
      margin-right: 20rpx;
    }

    .user-info {
      flex: 1;

      .username {
        display: block;
        font-size: 30rpx;
        font-weight: 500;
        color: #333333;
      }

      .time {
        display: block;
        font-size: 24rpx;
        color: #999999;
      }
    }
  }

  .post-content {
    display: block;
    font-size: 32rpx;
    color: #333333;
    line-height: 1.6;
    margin-bottom: 16rpx;
  }

  .post-images {
    display: flex;
    gap: 12rpx;
    margin-bottom: 16rpx;

    .post-image {
      width: 200rpx;
      height: 200rpx;
      border-radius: 12rpx;
    }
  }

  .post-actions {
    display: flex;
    gap: 48rpx;
    padding-top: 16rpx;
    border-top: 1rpx solid #F2F3F5;

    .action-item {
      display: flex;
      align-items: center;
      gap: 8rpx;

      .icon {
        font-size: 32rpx;
      }

      .count {
        font-size: 26rpx;
        color: #999999;
      }
    }
  }
}

.activity-card {
  .activity-title {
    display: block;
    font-size: 34rpx;
    font-weight: 500;
    color: #333333;
    margin-bottom: 16rpx;
  }

  .activity-meta {
    display: flex;
    flex-direction: column;
    gap: 8rpx;
    margin-bottom: 16rpx;

    .meta-item {
      font-size: 28rpx;
      color: #666666;
    }
  }

  .activity-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;

    .participants {
      font-size: 26rpx;
      color: #999999;
    }

    .join-btn {
      padding: 12rpx 28rpx;
      font-size: 26rpx;
      color: #2D5A4A;
      border: 1rpx solid #2D5A4A;
      border-radius: 32rpx;
    }
  }
}

.empty-tab {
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

.member-list {
  .member-card {
    display: flex;
    align-items: center;
    background: #FFFFFF;
    border-radius: 16rpx;
    padding: 24rpx;
    margin-bottom: 20rpx;
    box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
  }

  .member-avatar {
    width: 88rpx;
    height: 88rpx;
    border-radius: 50%;
    margin-right: 20rpx;
    background: #F0F0F0;
  }

  .member-info {
    flex: 1;

    .member-name {
      display: block;
      font-size: 32rpx;
      font-weight: 500;
      color: #333333;
      margin-bottom: 8rpx;
    }

    .member-time {
      display: block;
      font-size: 24rpx;
      color: #999999;
    }
  }

  .member-role {
    padding: 8rpx 20rpx;
    font-size: 24rpx;
    border-radius: 24rpx;

    &.role-3 {
      color: #E07B39;
      background: rgba(224, 123, 57, 0.12);
    }

    &.role-2 {
      color: #2D5A4A;
      background: rgba(45, 127, 249, 0.12);
    }

    &.role-1 {
      color: #999999;
      background: #F5F5F5;
    }
  }
}
</style>
