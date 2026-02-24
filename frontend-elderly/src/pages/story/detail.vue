<template>
  <view class="detail-page">
    <scroll-view class="content-scroll" scroll-y>
      <!-- 作者信息 -->
      <view class="author-section">
        <image
          class="avatar"
          :src="story.author?.avatar || '/static/avatar-default.png'"
          mode="aspectFill"
        ></image>
        <view class="author-info">
          <text class="author-name">{{ story.author?.nickname }}</text>
          <text class="publish-time">{{ formatTime(story.publishedAt) }}</text>
        </view>
        
        <!-- 更多操作 -->
        <view v-if="isMyStory" class="more-btn" @click="showActionSheet">
          <text class="more-icon">⋮</text>
        </view>
      </view>

      <!-- 故事内容 -->
      <view class="story-section">
        <text class="story-title">{{ story.title }}</text>
        <text class="story-content">{{ story.content }}</text>
        
        <!-- 图片 -->
        <view v-if="story.images && story.images.length > 0" class="story-images">
          <image
            v-for="(img, index) in story.images"
            :key="index"
            class="story-image"
            :src="img"
            mode="aspectFill"
            @click="previewImage(story.images, index)"
          ></image>
        </view>

        <!-- 语音 -->
        <view v-if="story.voiceUrl" class="voice-section" @click="playVoice">
          <text class="voice-icon">🎤</text>
          <text class="voice-text">{{ isPlaying ? '播放中...' : '点击播放语音' }}</text>
          <text class="voice-duration">{{ story.voiceDuration }}秒</text>
        </view>

        <!-- 标签 -->
        <view v-if="story.tags && story.tags.length > 0" class="story-tags">
          <text
            v-for="tag in story.tags"
            :key="tag"
            class="tag"
          >
            #{{ tag }}
          </text>
        </view>
      </view>

      <!-- 互动数据 -->
      <view class="stats-section">
        <view class="stat-item">
          <text class="stat-icon">👁️</text>
          <text class="stat-text">{{ story.viewCount || 0 }} 浏览</text>
        </view>
        <view class="stat-item">
          <text class="stat-icon">❤️</text>
          <text class="stat-text">{{ story.likeCount || 0 }} 点赞</text>
        </view>
        <view class="stat-item">
          <text class="stat-icon">💬</text>
          <text class="stat-text">{{ story.commentCount || 0 }} 评论</text>
        </view>
      </view>

      <!-- 评论列表 -->
      <view class="comment-section">
        <view class="section-header">
          <text class="section-title">评论 {{ story.commentCount || 0 }}</text>
        </view>

        <view v-if="comments.length > 0" class="comment-list">
          <view
            v-for="comment in comments"
            :key="comment.id"
            class="comment-item"
          >
            <image
              class="comment-avatar"
              :src="comment.author?.avatar || '/static/avatar-default.png'"
              mode="aspectFill"
            ></image>
            <view class="comment-content">
              <text class="comment-author">{{ comment.author?.nickname }}</text>
              <text class="comment-text">{{ comment.content }}</text>
              <view class="comment-footer">
                <text class="comment-time">{{ formatTime(comment.createdAt) }}</text>
                <view class="comment-actions">
                  <view class="action-item" @click="likeComment(comment)">
                    <text class="action-icon">{{ comment.isLiked ? '❤️' : '🤍' }}</text>
                    <text class="action-text">{{ comment.likeCount || 0 }}</text>
                  </view>
                  <view class="action-item" @click="replyComment(comment)">
                    <text class="action-icon">💬</text>
                    <text class="action-text">回复</text>
                  </view>
                </view>
              </view>

              <!-- 回复列表 -->
              <view v-if="comment.replies && comment.replies.length > 0" class="reply-list">
                <view
                  v-for="reply in comment.replies"
                  :key="reply.id"
                  class="reply-item"
                >
                  <text class="reply-author">{{ reply.author?.nickname }}</text>
                  <text class="reply-to"> 回复 </text>
                  <text class="reply-target">{{ reply.replyTo?.nickname }}</text>
                  <text class="reply-text">: {{ reply.content }}</text>
                </view>
              </view>
            </view>
          </view>
        </view>

        <view v-else class="empty-comments">
          <text class="empty-text">还没有评论，快来抢沙发吧～</text>
        </view>
      </view>
    </scroll-view>

    <!-- 底部操作栏 -->
    <view class="action-bar">
      <view class="input-wrapper" @click="showCommentInput">
        <text class="input-placeholder">说点什么...</text>
      </view>
      <view class="action-btns">
        <view class="action-btn" @click="toggleLike">
          <text class="btn-icon">{{ story.isLiked ? '❤️' : '🤍' }}</text>
          <text class="btn-text">{{ story.isLiked ? '已赞' : '点赞' }}</text>
        </view>
        <view class="action-btn" @click="shareStory">
          <text class="btn-icon">📤</text>
          <text class="btn-text">分享</text>
        </view>
      </view>
    </view>

    <!-- 评论输入弹窗 -->
    <view v-if="showInput" class="comment-modal" @click="hideCommentInput">
      <view class="modal-content" @click.stop>
          <textarea
          class="comment-input"
          v-model="commentContent"
          :placeholder="replyTo ? `回复 ${replyTo.author?.nickname}` : '写下你的评论...'"
          :focus="true"
          maxlength="500"
          auto-height
        />
        <view class="modal-footer">
          <button class="cancel-btn" @click="hideCommentInput">取消</button>
          <button class="submit-btn" @click="submitComment">发送</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import api from '@/common/api.js';
import { formatRelativeTime, showError, showSuccess, showLoading, hideLoading, getUserInfo } from '@/common/utils.js';

export default {
  data() {
    return {
      storyId: '',
      story: {},
      comments: [],
      commentContent: '',
      showInput: false,
      replyTo: null,
      isPlaying: false,
      innerAudioContext: null,
    };
  },

  computed: {
    isMyStory() {
      const userInfo = getUserInfo();
      return userInfo && this.story.userId === userInfo.id;
    },
  },

  onLoad(options) {
    this.storyId = options.id;
    this.loadStoryDetail();
    this.loadComments();
  },

  onUnload() {
    // 清理音频资源
    if (this.innerAudioContext) {
      this.innerAudioContext.destroy();
    }
  },

  methods: {
    // 加载故事详情
    async loadStoryDetail() {
      try {
        showLoading('加载中...');
        const result = await api.story.detail(this.storyId);
        this.story = result.data;
        hideLoading();
      } catch (error) {
        hideLoading();
        console.error('加载故事失败:', error);
        showError('加载失败');
      }
    },

    // 加载评论列表
    async loadComments() {
      try {
        const result = await api.story.comments(this.storyId);
        this.comments = result.data.list || [];
      } catch (error) {
        console.error('加载评论失败:', error);
      }
    },

    // 显示评论输入框
    showCommentInput() {
      this.showInput = true;
      this.replyTo = null;
    },

    // 隐藏评论输入框
    hideCommentInput() {
      this.showInput = false;
      this.commentContent = '';
      this.replyTo = null;
    },

    // 回复评论
    replyComment(comment) {
      this.replyTo = comment;
      this.showInput = true;
    },

    // 提交评论
    async submitComment() {
      if (!this.commentContent.trim()) {
        showError('请输入评论内容');
        return;
      }

      try {
        showLoading('发送中...');
        
        await api.story.addComment(this.storyId, {
          content: this.commentContent,
          parentId: this.replyTo ? this.replyTo.id : null,
        });

        hideLoading();
        showSuccess('评论成功');
        
        this.hideCommentInput();
        this.loadComments();
        
        // 更新评论数
        this.story.commentCount = (this.story.commentCount || 0) + 1;
      } catch (error) {
        hideLoading();
        console.error('评论失败:', error);
        showError('评论失败');
      }
    },

    // 点赞故事
    async toggleLike() {
      try {
        if (this.story.isLiked) {
          await api.story.unlike(this.storyId);
          this.story.likeCount--;
          this.story.isLiked = false;
        } else {
          await api.story.like(this.storyId);
          this.story.likeCount++;
          this.story.isLiked = true;
          showSuccess('点赞成功');
        }
      } catch (error) {
        console.error('点赞失败:', error);
      }
    },

    // 点赞评论
    async likeComment(comment) {
      try {
        await api.story.likeComment(this.storyId, comment.id);
        comment.likeCount = (comment.likeCount || 0) + 1;
        comment.isLiked = true;
        showSuccess('点赞成功');
      } catch (error) {
        console.error('点赞失败:', error);
        showError('点赞失败');
      }
    },

    // 播放语音
    playVoice() {
      if (!this.story.voiceUrl) return;

      if (!this.innerAudioContext) {
        this.innerAudioContext = uni.createInnerAudioContext();
        this.innerAudioContext.onPlay(() => {
          this.isPlaying = true;
        });
        this.innerAudioContext.onEnded(() => {
          this.isPlaying = false;
        });
        this.innerAudioContext.onError(() => {
          this.isPlaying = false;
          showError('播放失败');
        });
      }

      if (this.isPlaying) {
        this.innerAudioContext.pause();
        this.isPlaying = false;
      } else {
        this.innerAudioContext.src = this.story.voiceUrl;
        this.innerAudioContext.play();
      }
    },

    // 预览图片
    previewImage(images, current) {
      uni.previewImage({
        urls: images,
        current: current,
      });
    },

    // 分享故事
    shareStory() {
      uni.showShareMenu({
        withShareTicket: true,
      });
      showSuccess('点击右上角分享给好友');
    },

    // 显示操作菜单
    showActionSheet() {
      uni.showActionSheet({
        itemList: ['编辑', '删除'],
        success: (res) => {
          if (res.tapIndex === 0) {
            this.editStory();
          } else if (res.tapIndex === 1) {
            this.deleteStory();
          }
        },
      });
    },

    // 编辑故事
    editStory() {
      uni.navigateTo({
        url: `/pages/story/edit?id=${this.storyId}`,
      });
    },

    // 删除故事
    deleteStory() {
      uni.showModal({
        title: '确认删除',
        content: '删除后无法恢复，确定要删除这条故事吗？',
        success: async (res) => {
          if (res.confirm) {
            try {
              showLoading('删除中...');
              await api.story.delete(this.storyId);
              hideLoading();
              showSuccess('删除成功');
              
              setTimeout(() => {
                uni.navigateBack();
              }, 1000);
            } catch (error) {
              hideLoading();
              console.error('删除失败:', error);
            }
          }
        },
      });
    },

    // 格式化时间
    formatTime(time) {
      return formatRelativeTime(time);
    },
  },
};
</script>

<style lang="scss" scoped>
.detail-page {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #F7F8FA;
}

.content-scroll {
  flex: 1;
  padding-bottom: 120rpx;
}

.author-section {
  display: flex;
  align-items: center;
  padding: 32rpx;
  background: #FFFFFF;
  margin-bottom: 16rpx;

  .avatar {
    width: 96rpx;
    height: 96rpx;
    border-radius: 50%;
    margin-right: 24rpx;
  }

  .author-info {
    flex: 1;

    .author-name {
      display: block;
      font-size: 36rpx;
      font-weight: 500;
      color: #333333;
      margin-bottom: 8rpx;
    }

    .publish-time {
      display: block;
      font-size: 28rpx;
      color: #999999;
    }
  }

  .more-btn {
    padding: 0 16rpx;

    .more-icon {
      font-size: 48rpx;
      color: #999999;
    }
  }
}

.story-section {
  padding: 32rpx;
  background: #FFFFFF;
  margin-bottom: 16rpx;

  .story-title {
    display: block;
    font-size: 44rpx;
    font-weight: 600;
    color: #333333;
    line-height: 1.4;
    margin-bottom: 24rpx;
  }

  .story-content {
    display: block;
    font-size: 36rpx;
    color: #666666;
    line-height: 1.8;
    margin-bottom: 32rpx;
  }

  .story-images {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 16rpx;
    margin-bottom: 32rpx;

    .story-image {
      width: 100%;
      height: 200rpx;
      border-radius: 12rpx;
    }
  }

  .voice-section {
    display: flex;
    align-items: center;
    padding: 24rpx;
    background: #F7F8FA;
    border-radius: 12rpx;
    margin-bottom: 32rpx;

    .voice-icon {
      font-size: 48rpx;
      margin-right: 16rpx;
    }

    .voice-text {
      flex: 1;
      font-size: 32rpx;
      color: #666666;
    }

    .voice-duration {
      font-size: 28rpx;
      color: #999999;
    }
  }

  .story-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 16rpx;

    .tag {
      font-size: 28rpx;
      color: #1989FA;
    }
  }
}

.stats-section {
  display: flex;
  justify-content: space-around;
  padding: 32rpx;
  background: #FFFFFF;
  margin-bottom: 16rpx;

  .stat-item {
    display: flex;
    flex-direction: column;
    align-items: center;

    .stat-icon {
      font-size: 48rpx;
      margin-bottom: 12rpx;
    }

    .stat-text {
      font-size: 28rpx;
      color: #666666;
    }
  }
}

.comment-section {
  background: #FFFFFF;
  padding: 32rpx;

  .section-header {
    margin-bottom: 32rpx;

    .section-title {
      font-size: 36rpx;
      font-weight: 600;
      color: #333333;
    }
  }

  .comment-list {
    .comment-item {
      display: flex;
      margin-bottom: 32rpx;

      .comment-avatar {
        width: 72rpx;
        height: 72rpx;
        border-radius: 50%;
        margin-right: 16rpx;
      }

      .comment-content {
        flex: 1;

        .comment-author {
          display: block;
          font-size: 32rpx;
          font-weight: 500;
          color: #333333;
          margin-bottom: 8rpx;
        }

        .comment-text {
          display: block;
          font-size: 32rpx;
          color: #666666;
          line-height: 1.6;
          margin-bottom: 12rpx;
        }

        .comment-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;

          .comment-time {
            font-size: 24rpx;
            color: #999999;
          }

          .comment-actions {
            display: flex;
            gap: 32rpx;

            .action-item {
              display: flex;
              align-items: center;
              gap: 8rpx;

              .action-icon {
                font-size: 28rpx;
              }

              .action-text {
                font-size: 24rpx;
                color: #999999;
              }
            }
          }
        }

        .reply-list {
          margin-top: 16rpx;
          padding: 16rpx;
          background: #F7F8FA;
          border-radius: 8rpx;

          .reply-item {
            font-size: 28rpx;
            line-height: 1.6;
            margin-bottom: 12rpx;

            &:last-child {
              margin-bottom: 0;
            }

            .reply-author,
            .reply-target {
              color: #1989FA;
            }

            .reply-to {
              color: #999999;
            }

            .reply-text {
              color: #666666;
            }
          }
        }
      }
    }
  }

  .empty-comments {
    text-align: center;
    padding: 80rpx 0;

    .empty-text {
      font-size: 32rpx;
      color: #999999;
    }
  }
}

.action-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 16rpx 32rpx;
  background: #FFFFFF;
  border-top: 1rpx solid #EBEDF0;
  safe-area-inset-bottom: constant(safe-area-inset-bottom);
  safe-area-inset-bottom: env(safe-area-inset-bottom);

  .input-wrapper {
    flex: 1;
    height: 72rpx;
    padding: 0 24rpx;
    background: #F7F8FA;
    border-radius: 36rpx;
    display: flex;
    align-items: center;

    .input-placeholder {
      font-size: 32rpx;
      color: #999999;
    }
  }

  .action-btns {
    display: flex;
    gap: 24rpx;

    .action-btn {
      display: flex;
      flex-direction: column;
      align-items: center;

      .btn-icon {
        font-size: 44rpx;
        margin-bottom: 4rpx;
      }

      .btn-text {
        font-size: 24rpx;
        color: #666666;
      }
    }
  }
}

.comment-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: flex-end;
  z-index: 999;

  .modal-content {
    width: 100%;
    background: #FFFFFF;
    border-radius: 32rpx 32rpx 0 0;
    padding: 32rpx;

    .comment-input {
      width: 100%;
      min-height: 200rpx;
      font-size: 36rpx;
      color: #333333;
      line-height: 1.6;
      margin-bottom: 24rpx;
    }

    .modal-footer {
      display: flex;
      gap: 24rpx;

      .cancel-btn,
      .submit-btn {
        flex: 1;
        height: 88rpx;
        line-height: 88rpx;
        font-size: 36rpx;
        border-radius: 44rpx;
        border: none;
      }

      .cancel-btn {
        color: #666666;
        background: #F7F8FA;
      }

      .submit-btn {
        color: #FFFFFF;
        background: #1989FA;
      }
    }
  }
}
</style>


