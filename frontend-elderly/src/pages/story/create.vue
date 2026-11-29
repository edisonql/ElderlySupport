<template>
  <view class="create-page">
    <view class="form">
      <!-- 标题 -->
      <view class="form-item">
        <input
          class="title-input"
          v-model="form.title"
          placeholder="请输入标题（必填）"
          maxlength="100"
          placeholder-class="placeholder"
        />
      </view>

      <!-- 内容 -->
      <view class="form-item">
        <textarea
          class="content-input"
          v-model="form.content"
          placeholder="写下您的人生故事..."
          maxlength="5000"
          :auto-height="true"
          placeholder-class="placeholder"
        />
      </view>

      <!-- 图片 -->
      <view class="image-section">
        <view class="image-list">
          <view
            v-for="(img, index) in form.images"
            :key="index"
            class="image-item"
          >
            <image class="image" :src="img" mode="aspectFill"></image>
            <view class="remove-btn" @click="removeImage(index)">×</view>
          </view>
          
          <view
            v-if="form.images.length < 9"
            class="upload-btn"
            @click="chooseImage"
          >
            <text class="upload-icon">+</text>
            <text class="upload-text">添加图片</text>
          </view>
        </view>
      </view>

      <!-- AI润色 -->
      <view class="ai-section">
        <view class="section-header">
          <text class="section-title">AI智能助手</text>
        </view>
        <view class="ai-options">
          <view class="ai-item" @click="polishContent" :class="{ disabled: !form.content }">
            <text class="ai-icon">✨</text>
            <view class="ai-info">
              <text class="ai-title">AI润色</text>
              <text class="ai-desc">让故事更生动流畅</text>
            </view>
          </view>
          <view class="ai-item" @click="goAutobiography">
            <text class="ai-icon">📖</text>
            <view class="ai-info">
              <text class="ai-title">人生自传</text>
              <text class="ai-desc">整理多个故事成传记</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 语音录入 -->
      <view v-if="showVoiceInput" class="voice-section">
        <view class="section-header">
          <text class="section-title">语音录入</text>
          <text class="close-btn" @click="closeVoiceInput">×</text>
        </view>
        <voice-input 
          @record="handleVoiceRecord"
          @convert="handleVoiceConvert"
        />
      </view>
      
      <!-- 语音按钮 -->
      <view v-if="!showVoiceInput" class="voice-trigger" @click="openVoiceInput">
        <text class="trigger-icon">🎤</text>
        <text class="trigger-text">语音录入</text>
      </view>

      <!-- 标签 -->
      <view class="tag-section">
        <text class="section-title">选择标签</text>
        <view class="tag-list">
          <view
            v-for="tag in allTags"
            :key="tag"
            class="tag-item"
            :class="{ active: form.tags.includes(tag) }"
            @click="toggleTag(tag)"
          >
            {{ tag }}
          </view>
        </view>
      </view>

      <!-- 隐私设置 -->
      <view class="privacy-section">
        <text class="section-title">隐私设置</text>
        <view class="privacy-options">
          <view
            v-for="option in privacyOptions"
            :key="option.value"
            class="privacy-item"
            :class="{ active: form.privacy === option.value }"
            @click="selectPrivacy(option.value)"
          >
            <text class="privacy-icon">{{ option.icon }}</text>
            <text class="privacy-text">{{ option.label }}</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 底部操作栏 -->
    <view class="action-bar">
      <button class="action-btn secondary" @click="saveDraft">保存草稿</button>
      <button class="action-btn primary" @click="publish">发布</button>
    </view>
  </view>
</template>

<script>
import api from '@/common/api.js';
import { 
  chooseImage, 
  showError, 
  showSuccess, 
  showLoading, 
  hideLoading,
  optimisticUpdate,
  eventBus,
  EVENTS,
  refreshManager,
  getUserInfo,
} from '@/common/utils.js';
import VoiceInput from '@/components/voice-input.vue';

export default {
  components: {
    VoiceInput,
  },

  data() {
    return {
      form: {
        title: '',
        content: '',
        images: [],
        voiceUrl: '',
        voiceDuration: 0,
        tags: [],
        privacy: 1,
      },
      allTags: ['童年', '家庭', '工作', '爱好', '旅行', '回忆', '感悟', '朋友'],
      privacyOptions: [
        { value: 1, label: '公开', icon: '🌍' },
        { value: 2, label: '仅家人', icon: '👨‍👩‍👧‍👦' },
        { value: 3, label: '私密', icon: '🔒' },
      ],
      showVoiceInput: false,
    };
  },

  onLoad() {
    // 加载草稿
    this.loadDraft();
  },

  methods: {
    // 加载草稿
    loadDraft() {
      try {
        const draft = uni.getStorageSync('story_draft');
        if (draft) {
          uni.showModal({
            title: '发现草稿',
            content: '是否加载上次保存的草稿？',
            success: (res) => {
              if (res.confirm) {
                this.form = {
                  title: draft.title || '',
                  content: draft.content || '',
                  images: draft.images || [],
                  voiceUrl: draft.voiceUrl || '',
                  voiceDuration: draft.voiceDuration || 0,
                  tags: draft.tags || [],
                  privacy: draft.privacy || 1,
                };
                showSuccess('草稿已加载');
              }
            },
          });
        }
      } catch (error) {
        console.error('加载草稿失败:', error);
      }
    },

    // 清除草稿
    clearDraft() {
      try {
        uni.removeStorageSync('story_draft');
      } catch (error) {
        console.error('清除草稿失败:', error);
      }
    },

    // 选择图片
    async chooseImage() {
      try {
        const tempFilePaths = await chooseImage(9 - this.form.images.length);
        
        showLoading('上传中...');
        
        for (const filePath of tempFilePaths) {
          const result = await api.upload.image(filePath);
          this.form.images.push(result.data.url);
        }
        
        hideLoading();
        showSuccess('上传成功');
      } catch (error) {
        hideLoading();
        console.error('上传失败:', error);
        showError('上传失败');
      }
    },

    // 删除图片
    removeImage(index) {
      this.form.images.splice(index, 1);
    },

    // 切换标签
    toggleTag(tag) {
      const index = this.form.tags.indexOf(tag);
      if (index > -1) {
        this.form.tags.splice(index, 1);
      } else {
        if (this.form.tags.length < 5) {
          this.form.tags.push(tag);
        } else {
          showError('最多选择5个标签');
        }
      }
    },

    // 选择隐私设置
    selectPrivacy(value) {
      this.form.privacy = value;
    },

    // 保存草稿
    saveDraft() {
      if (!this.form.title && !this.form.content) {
        showError('请至少填写标题或内容');
        return;
      }

      try {
        // 生成草稿key
        const draftKey = 'story_draft';
        
        // 保存到本地存储
        const draft = {
          ...this.form,
          savedAt: new Date().toISOString(),
        };
        
        uni.setStorageSync(draftKey, draft);
        showSuccess('草稿已保存');
      } catch (error) {
        console.error('保存草稿失败:', error);
        showError('保存失败');
      }
    },

    // 打开语音录入
    openVoiceInput() {
      this.showVoiceInput = true;
    },

    // 关闭语音录入
    closeVoiceInput() {
      this.showVoiceInput = false;
    },

    // 处理语音录制
    handleVoiceRecord(data) {
      this.form.voiceUrl = data.url;
      this.form.voiceDuration = data.duration;
    },

    // 处理语音转文字
    handleVoiceConvert(data) {
      // 将识别的文字添加到内容中
      if (this.form.content) {
        this.form.content += '\n\n' + data.text;
      } else {
        this.form.content = data.text;
      }
      
      this.form.voiceUrl = data.voiceUrl;
      this.form.voiceDuration = data.duration;
      
      this.closeVoiceInput();
    },

    // AI润色
    async polishContent() {
      if (!this.form.content) {
        showError('请先输入或录制故事内容');
        return;
      }

      try {
        showLoading('AI润色中...');
        const result = await api.storyAi.polish({
          title: this.form.title,
          content: this.form.content,
          style: 2, // 文学风格
        });

        hideLoading();

        if (result.data && result.data.polished) {
          this.form.title = result.data.polished.title || this.form.title;
          this.form.content = result.data.polished.content || this.form.content;
          showSuccess('润色完成，请检查内容');
        } else {
          showError('润色返回格式异常');
        }
      } catch (error) {
        hideLoading();
        console.error('AI润色失败:', error);
        showError(error.message || 'AI润色服务暂时不可用');
      }
    },

    // 跳转到自传生成页面
    goAutobiography() {
      uni.navigateTo({
        url: '/pages/story/autobiography',
      });
    },

    // 发布（使用乐观更新）
    async publish() {
      if (!this.form.title) {
        showError('请填写标题');
        return;
      }

      if (!this.form.content) {
        showError('请填写内容');
        return;
      }

      const userInfo = getUserInfo();
      const tempStory = {
        id: `temp_${Date.now()}`,
        title: this.form.title,
        content: this.form.content,
        images: this.form.images,
        voiceUrl: this.form.voiceUrl,
        voiceDuration: this.form.voiceDuration,
        tags: this.form.tags,
        privacy: this.form.privacy,
        type: 1,
        author: {
          nickname: userInfo?.nickname || '我',
          avatar: userInfo?.avatar || '',
        },
        publishedAt: new Date().toISOString(),
        likeCount: 0,
        commentCount: 0,
        viewCount: 0,
        _isOptimistic: true,
      };

      try {
        await optimisticUpdate(
          // API调用
          () => api.story.create({
            title: this.form.title,
            content: this.form.content,
            images: this.form.images,
            voiceUrl: this.form.voiceUrl,
            voiceDuration: this.form.voiceDuration,
            tags: this.form.tags,
            privacy: this.form.privacy,
            type: this.form.voiceUrl ? 2 : 1,
          }),
          {
            // 乐观更新：立即发送事件
            onOptimistic: () => {
              eventBus.emit(EVENTS.STORY_CREATED, { story: tempStory });
              // 标记故事列表页需要刷新
              refreshManager.markNeedsRefresh('/pages/story/story');
            },
            
            // 成功回调：用真实数据替换临时数据
            onSuccess: (result) => {
              eventBus.emit(EVENTS.STORY_UPDATED, {
                storyId: tempStory.id,
                updates: result.data,
              });
              
              // 清除草稿
              this.clearDraft();
              
              // 延迟返回
              setTimeout(() => {
                uni.navigateBack();
              }, 500);
            },
            
            // 失败回调：移除临时故事
            onError: (error) => {
              eventBus.emit(EVENTS.STORY_DELETED, { storyId: tempStory.id });
              showError(error.message || '发布失败');
            },
            
            showLoading: '发布中...',
            successMessage: '发布成功',
          }
        );
      } catch (error) {
        console.error('发布失败:', error);
        // 错误已在optimisticUpdate中处理
      }
    },
  },
};
</script>

<style lang="scss" scoped>
.create-page {
  min-height: 100vh;
  background: #F7F8FA;
  padding-bottom: 160rpx;
}

.form {
  .form-item {
    background: #FFFFFF;
    margin-bottom: 16rpx;
    padding: 32rpx;

    .title-input {
      width: 100%;
      font-size: 40rpx;
      font-weight: 600;
      color: #333333;
      line-height: 1.4;
    }

    .content-input {
      width: 100%;
      min-height: 400rpx;
      font-size: 36rpx;
      color: #333333;
      line-height: 1.8;
    }

    .placeholder {
      color: #999999;
    }
  }
}

.image-section {
  background: #FFFFFF;
  padding: 32rpx;
  margin-bottom: 16rpx;

  .image-list {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 16rpx;

    .image-item {
      position: relative;
      padding-bottom: 100%;

      .image {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        border-radius: 12rpx;
      }

      .remove-btn {
        position: absolute;
        top: -12rpx;
        right: -12rpx;
        width: 48rpx;
        height: 48rpx;
        background: #FF6B6B;
        color: #FFFFFF;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 40rpx;
        line-height: 1;
      }
    }

    .upload-btn {
      padding-bottom: 100%;
      position: relative;
      border: 2rpx dashed #DCDCDC;
      border-radius: 12rpx;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;

      .upload-icon {
        font-size: 48rpx;
        color: #999999;
        margin-bottom: 8rpx;
      }

      .upload-text {
        position: absolute;
        bottom: 20rpx;
        font-size: 24rpx;
        color: #999999;
      }
    }
  }
}

.tag-section,
.privacy-section {
  background: #FFFFFF;
  padding: 32rpx;
  margin-bottom: 16rpx;

  .section-title {
    display: block;
    font-size: 36rpx;
    font-weight: 500;
    color: #333333;
    margin-bottom: 24rpx;
  }

  .tag-list {
    display: flex;
    flex-wrap: wrap;
    gap: 16rpx;

    .tag-item {
      padding: 16rpx 32rpx;
      font-size: 32rpx;
      color: #666666;
      background: #F7F8FA;
      border-radius: 40rpx;
      border: 2rpx solid transparent;

      &.active {
        color: #1989FA;
        background: #E6F2FF;
        border-color: #1989FA;
      }
    }
  }

  .privacy-options {
    display: flex;
    gap: 24rpx;

    .privacy-item {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 32rpx 16rpx;
      background: #F7F8FA;
      border-radius: 16rpx;
      border: 2rpx solid transparent;

      &.active {
        background: #E6F2FF;
        border-color: #1989FA;
      }

      .privacy-icon {
        font-size: 48rpx;
        margin-bottom: 12rpx;
      }

      .privacy-text {
        font-size: 28rpx;
        color: #666666;
      }
    }
  }
}

.ai-section {
  background: #FFFFFF;
  margin-bottom: 16rpx;

  .section-header {
    padding: 32rpx 32rpx 16rpx;
    border-bottom: 1rpx solid #F7F8FA;

    .section-title {
      font-size: 36rpx;
      font-weight: 500;
      color: #333333;
    }
  }

  .ai-options {
    display: flex;
    gap: 24rpx;
    padding: 32rpx;

    .ai-item {
      flex: 1;
      display: flex;
      align-items: center;
      gap: 20rpx;
      padding: 32rpx;
      background: linear-gradient(135deg, #F0F7FF 0%, #E6F2FF 100%);
      border-radius: 16rpx;
      border: 2rpx solid transparent;

      &.disabled {
        opacity: 0.5;
      }

      .ai-icon {
        font-size: 48rpx;
      }

      .ai-info {
        flex: 1;

        .ai-title {
          display: block;
          font-size: 32rpx;
          font-weight: 500;
          color: #333333;
          margin-bottom: 8rpx;
        }

        .ai-desc {
          font-size: 24rpx;
          color: #666666;
        }
      }
    }
  }
}

.voice-section {
  background: #FFFFFF;
  margin-bottom: 16rpx;

  .section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 32rpx 32rpx 0;

    .section-title {
      font-size: 36rpx;
      font-weight: 500;
      color: #333333;
    }

    .close-btn {
      font-size: 56rpx;
      font-weight: 300;
      color: #999999;
      line-height: 1;
    }
  }
}

.voice-trigger {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16rpx;
  padding: 32rpx;
  background: #FFFFFF;
  margin-bottom: 16rpx;

  .trigger-icon {
    font-size: 48rpx;
  }

  .trigger-text {
    font-size: 36rpx;
    color: #666666;
  }
}

.action-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  gap: 24rpx;
  padding: 24rpx 32rpx;
  background: #FFFFFF;
  border-top: 1rpx solid #EBEDF0;
  safe-area-inset-bottom: constant(safe-area-inset-bottom);
  safe-area-inset-bottom: env(safe-area-inset-bottom);

  .action-btn {
    flex: 1;
    height: 88rpx;
    line-height: 88rpx;
    font-size: 36rpx;
    font-weight: 500;
    border-radius: 44rpx;
    border: none;

    &.secondary {
      color: #666666;
      background: #F7F8FA;
    }

    &.primary {
      color: #FFFFFF;
      background: linear-gradient(135deg, #2D5A4A 0%, #3D7A64 100%);
    }
  }
}
</style>

