<template>
  <view class="moments-page">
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

    <!-- 动态列表 -->
    <scroll-view
      class="moment-list"
      scroll-y
      @scrolltolower="loadMore"
      refresher-enabled
      :refresher-triggered="refreshing"
      @refresherrefresh="onRefresh"
    >
      <view
        v-for="moment in moments"
        :key="moment.id"
        class="moment-card"
      >
        <view class="moment-header">
          <image
            class="avatar"
            :src="moment.user?.avatar || '/static/avatar-default.png'"
            mode="aspectFill"
          ></image>
          <view class="user-info">
            <text class="username">{{ moment.user?.nickname || '匿名用户' }}</text>
            <text class="time">{{ formatRelativeTime(moment.createdAt) }}</text>
          </view>
        </view>

        <text class="moment-content">{{ moment.content }}</text>

        <view v-if="moment.images && moment.images.length > 0" class="moment-images">
          <image
            v-for="(img, idx) in moment.images"
            :key="idx"
            class="moment-image"
            :src="img"
            mode="aspectFill"
            @click="previewImages(moment.images, idx)"
          ></image>
        </view>

        <view class="moment-actions">
          <view class="action-btn" @click="toggleLike(moment)">
            <text class="icon" :class="{ liked: moment.isLiked }">{{ moment.isLiked ? '❤️' : '🤍' }}</text>
            <text class="count">{{ moment.likeCount || 0 }}</text>
          </view>
          <view class="action-btn" @click="toggleComments(moment)">
            <text class="icon">💬</text>
            <text class="count">{{ moment.commentCount || 0 }}</text>
          </view>
        </view>

        <!-- 评论列表 -->
        <view v-if="moment.showComments" class="comment-section">
          <view
            v-for="comment in moment.comments"
            :key="comment.id"
            class="comment-item"
          >
            <text class="comment-user">{{ comment.user?.nickname || '匿名' }}：</text>
            <text class="comment-content">{{ comment.content }}</text>
          </view>
          <view v-if="!moment.comments || moment.comments.length === 0" class="no-comment">
            <text class="no-comment-text">暂无评论</text>
          </view>
          <view class="comment-input-row">
            <input
              class="comment-input"
              v-model="moment.commentText"
              placeholder="说点什么..."
              confirm-type="send"
              @confirm="submitComment(moment)"
            />
            <view class="comment-send" @click="submitComment(moment)">发送</view>
          </view>
        </view>
      </view>

      <view v-if="loading" class="loading-more">
        <text class="loading-text">加载中...</text>
      </view>
      <view v-if="!hasMore && moments.length > 0" class="no-more">
        <text class="no-more-text">没有更多了</text>
      </view>

      <view v-if="moments.length === 0 && !loading" class="empty-state">
        <text class="empty-icon">📸</text>
        <text class="empty-text">{{ emptyText }}</text>
        <text class="empty-hint">点击下方按钮发布第一条动态吧</text>
      </view>
    </scroll-view>

    <!-- 发布按钮 -->
    <view class="publish-btn" @click="showPublishModal">
      <text class="publish-icon">＋</text>
    </view>

    <!-- 发布弹窗 -->
    <view v-if="showModal" class="modal-mask" @click="hidePublishModal">
      <view class="modal-content" @click.stop>
        <view class="modal-header">
          <text class="modal-title">发布动态</text>
          <text class="modal-close" @click="hidePublishModal">✕</text>
        </view>
        <textarea
          v-model="publishText"
          class="publish-textarea"
          placeholder="分享此刻的心情..."
          maxlength="2000"
        />
        <view class="image-picker">
          <view
            v-for="(img, idx) in pickedImages"
            :key="idx"
            class="picked-image-wrap"
          >
            <image class="picked-image" :src="img" mode="aspectFill"></image>
            <text class="remove-image" @click="removeImage(idx)">✕</text>
          </view>
          <view v-if="pickedImages.length < 9" class="add-image" @click="chooseImage">
            <text class="add-icon">＋</text>
          </view>
        </view>
        <view class="modal-footer">
          <view class="submit-btn" :class="{ disabled: !publishText }" @click="submitPublish">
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
      tabs: [
        { label: '全部', value: 'all' },
        { label: '我的', value: 'mine' },
      ],
      currentTab: 'all',
      moments: [],
      page: 1,
      pageSize: 10,
      total: 0,
      loading: false,
      refreshing: false,
      hasMore: true,
      showModal: false,
      publishText: '',
      pickedImages: [],
    };
  },

  onLoad(options) {
    if (options.id) {
      // 从 social.vue 跳转过来时定位到该动态
      this.currentTab = 'all';
      this.loadMoments();
    }
  },

  onShow() {
    this.loadMoments();
  },

  methods: {
    formatRelativeTime,

    switchTab(tab) {
      if (this.currentTab === tab) return;
      this.currentTab = tab;
      this.page = 1;
      this.moments = [];
      this.hasMore = true;
      this.loadMoments();
    },

    async loadMoments() {
      if (this.loading) return;
      this.loading = true;
      try {
        const params = { page: this.page, pageSize: this.pageSize };
        let res;
        if (this.currentTab === 'mine') {
          res = await api.social.moments.mine(params);
        } else {
          res = await api.social.moments.list(params);
        }
        const data = res.data || {};
        const list = data.list || [];
        const normalized = list.map((m) => ({
          ...m,
          showComments: false,
          comments: [],
          commentText: '',
        }));
        if (this.page === 1) {
          this.moments = normalized;
        } else {
          this.moments = [...this.moments, ...normalized];
        }
        this.total = data.total || 0;
        this.hasMore = this.moments.length < this.total;
      } catch (err) {
        console.error('加载动态失败:', err);
        if (this.page === 1) this.moments = [];
      } finally {
        this.loading = false;
        this.refreshing = false;
      }
    },

    loadMore() {
      if (!this.hasMore || this.loading) return;
      this.page++;
      this.loadMoments();
    },

    onRefresh() {
      this.refreshing = true;
      this.page = 1;
      this.hasMore = true;
      this.loadMoments();
    },

    async toggleLike(moment) {
      try {
        if (moment.isLiked) {
          await api.social.moments.unlike(moment.id);
          moment.isLiked = false;
          moment.likeCount = Math.max(0, (moment.likeCount || 0) - 1);
        } else {
          await api.social.moments.like(moment.id);
          moment.isLiked = true;
          moment.likeCount = (moment.likeCount || 0) + 1;
        }
      } catch (err) {
        console.error('点赞操作失败:', err);
      }
    },

    async toggleComments(moment) {
      moment.showComments = !moment.showComments;
      if (moment.showComments && moment.comments.length === 0) {
        this.loadComments(moment);
      }
    },

    async loadComments(moment) {
      try {
        const res = await api.social.moments.comments(moment.id, {
          page: 1,
          pageSize: 20,
        });
        moment.comments = (res.data?.list) || [];
      } catch (err) {
        console.error('加载评论失败:', err);
      }
    },

    async submitComment(moment) {
      const content = (moment.commentText || '').trim();
      if (!content) {
        uni.showToast({ title: '请输入评论内容', icon: 'none' });
        return;
      }
      try {
        await api.social.moments.addComment(moment.id, { content });
        moment.commentText = '';
        moment.commentCount = (moment.commentCount || 0) + 1;
        this.loadComments(moment);
      } catch (err) {
        console.error('发表评论失败:', err);
      }
    },

    previewImages(images, idx) {
      uni.previewImage({
        urls: images,
        current: idx,
      });
    },

    showPublishModal() {
      this.showModal = true;
      this.publishText = '';
      this.pickedImages = [];
    },

    hidePublishModal() {
      this.showModal = false;
    },

    chooseImage() {
      const remain = 9 - this.pickedImages.length;
      uni.chooseImage({
        count: remain,
        success: (res) => {
          const paths = res.tempFilePaths || [];
          const uploads = paths.map((p) => api.upload.image(p));
          Promise.all(uploads)
            .then((results) => {
              const urls = results.map((r) => r.data?.url || r.url || '');
              this.pickedImages = [...this.pickedImages, ...urls];
            })
            .catch((err) => {
              console.error('上传图片失败:', err);
              uni.showToast({ title: '上传图片失败', icon: 'none' });
            });
        },
      });
    },

    removeImage(idx) {
      this.pickedImages.splice(idx, 1);
    },

    async submitPublish() {
      const content = (this.publishText || '').trim();
      if (!content) {
        uni.showToast({ title: '请输入内容', icon: 'none' });
        return;
      }
      try {
        await api.social.moments.create({
          content,
          images: this.pickedImages,
        });
        uni.showToast({ title: '发布成功', icon: 'success' });
        this.hidePublishModal();
        this.currentTab = 'all';
        this.page = 1;
        this.moments = [];
        this.hasMore = true;
        this.loadMoments();
      } catch (err) {
        console.error('发布失败:', err);
      }
    },
  },
};
</script>

<style lang="scss" scoped>
.moments-page {
  min-height: 100vh;
  background: #F7F8FA;
  padding-bottom: 160rpx;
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

.moment-list {
  height: calc(100vh - 280rpx);
  padding: 24rpx 32rpx;
}

.moment-card {
  background: #FFFFFF;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);

  .moment-header {
    display: flex;
    align-items: center;
    margin-bottom: 16rpx;

    .avatar {
      width: 80rpx;
      height: 80rpx;
      border-radius: 50%;
      margin-right: 20rpx;
      background: #F0F0F0;
    }

    .user-info {
      flex: 1;

      .username {
        display: block;
        font-size: 32rpx;
        font-weight: 500;
        color: #333333;
        margin-bottom: 8rpx;
      }

      .time {
        display: block;
        font-size: 24rpx;
        color: #999999;
      }
    }
  }

  .moment-content {
    display: block;
    font-size: 32rpx;
    color: #333333;
    line-height: 1.6;
    margin-bottom: 16rpx;
    word-break: break-all;
  }

  .moment-images {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12rpx;
    margin-bottom: 16rpx;

    .moment-image {
      width: 100%;
      height: 200rpx;
      border-radius: 12rpx;
    }
  }

  .moment-actions {
    display: flex;
    gap: 48rpx;
    padding-top: 16rpx;
    border-top: 1rpx solid #F2F3F5;

    .action-btn {
      display: flex;
      align-items: center;
      gap: 12rpx;

      .icon {
        font-size: 36rpx;

        &.liked {
          font-size: 40rpx;
        }
      }

      .count {
        font-size: 28rpx;
        color: #999999;
      }
    }
  }

  .comment-section {
    margin-top: 16rpx;
    padding-top: 16rpx;
    border-top: 1rpx solid #F2F3F5;
    background: #FAFAFA;
    border-radius: 12rpx;
    padding: 16rpx;

    .comment-item {
      margin-bottom: 12rpx;

      .comment-user {
        font-size: 26rpx;
        color: #2D5A4A;
      }

      .comment-content {
        font-size: 26rpx;
        color: #333333;
      }
    }

    .no-comment {
      padding: 16rpx 0;
      text-align: center;

      .no-comment-text {
        font-size: 24rpx;
        color: #BBBBBB;
      }
    }

    .comment-input-row {
      display: flex;
      align-items: center;
      margin-top: 8rpx;

      .comment-input {
        flex: 1;
        height: 64rpx;
        padding: 0 20rpx;
        background: #FFFFFF;
        border-radius: 32rpx;
        font-size: 26rpx;
        color: #333333;
        border: 1rpx solid #F2F3F5;
      }

      .comment-send {
        margin-left: 16rpx;
        padding: 14rpx 28rpx;
        font-size: 26rpx;
        color: #FFFFFF;
        background: #2D5A4A;
        border-radius: 32rpx;
      }
    }
  }
}

.publish-btn {
  position: fixed;
  right: 40rpx;
  bottom: 80rpx;
  width: 100rpx;
  height: 100rpx;
  border-radius: 50%;
  background: #2D5A4A;
  box-shadow: 0 8rpx 24rpx rgba(45, 90, 74, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;

  .publish-icon {
    font-size: 56rpx;
    color: #FFFFFF;
  }
}

.modal-mask {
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
    max-height: 75vh;
    background: #FFFFFF;
    border-radius: 24rpx 24rpx 0 0;
    padding: 32rpx;
    box-sizing: border-box;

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

    .publish-textarea {
      width: 100%;
      min-height: 180rpx;
      padding: 20rpx;
      font-size: 30rpx;
      border: 1rpx solid #E8E8E8;
      border-radius: 12rpx;
      margin-bottom: 20rpx;
      box-sizing: border-box;
    }

    .image-picker {
      display: flex;
      flex-wrap: wrap;
      gap: 16rpx;
      margin-bottom: 24rpx;

      .picked-image-wrap {
        position: relative;
        width: 160rpx;
        height: 160rpx;

        .picked-image {
          width: 100%;
          height: 100%;
          border-radius: 12rpx;
        }

        .remove-image {
          position: absolute;
          top: -12rpx;
          right: -12rpx;
          width: 40rpx;
          height: 40rpx;
          border-radius: 50%;
          background: rgba(0, 0, 0, 0.6);
          color: #FFFFFF;
          font-size: 24rpx;
          line-height: 40rpx;
          text-align: center;
        }
      }

      .add-image {
        width: 160rpx;
        height: 160rpx;
        border: 2rpx dashed #CCCCCC;
        border-radius: 12rpx;
        display: flex;
        align-items: center;
        justify-content: center;

        .add-icon {
          font-size: 56rpx;
          color: #CCCCCC;
        }
      }
    }

    .modal-footer {
      .submit-btn {
        width: 100%;
        text-align: center;
        padding: 24rpx 0;
        font-size: 32rpx;
        color: #FFFFFF;
        background: #2D5A4A;
        border-radius: 12rpx;

        &.disabled {
          opacity: 0.5;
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
