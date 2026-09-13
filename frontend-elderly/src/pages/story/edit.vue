<template>
  <view class="edit-page">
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

      <!-- 已有语音 -->
      <view v-else-if="form.voiceUrl" class="voice-section">
        <view class="voice-item" @click="playVoice">
          <text class="voice-icon">🎤</text>
          <text class="voice-text">{{ isPlaying ? '播放中...' : '点击播放语音' }}</text>
          <text class="voice-duration">{{ form.voiceDuration }}秒</text>
        </view>
        <view class="voice-actions-row">
          <view class="voice-remove" @click="removeVoice">
            <text class="remove-text">删除语音</text>
          </view>
          <view class="voice-rerecord" @click="openVoiceInput">
            <text class="rerecord-text">重新录制</text>
          </view>
        </view>
      </view>

      <!-- 添加语音按钮 -->
      <view v-else class="voice-trigger" @click="openVoiceInput">
        <text class="trigger-icon">🎤</text>
        <text class="trigger-text">添加语音</text>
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
      <button class="action-btn secondary" @click="cancel">取消</button>
      <button class="action-btn primary" @click="save">保存</button>
    </view>
  </view>
</template>

<script>
import api from '@/common/api.js';
import { chooseImage, showError, showSuccess, showLoading, hideLoading } from '@/common/utils.js';
import VoiceInput from '@/components/voice-input.vue';

export default {
  components: {
    VoiceInput,
  },

  data() {
    return {
      storyId: '',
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
      isPlaying: false,
      innerAudioContext: null,
      showVoiceInput: false,
    };
  },

  onLoad(options) {
    this.storyId = options.id;
    this.loadStory();
  },

  onUnload() {
    // 清理音频资源
    if (this.innerAudioContext) {
      this.innerAudioContext.destroy();
    }
  },

  methods: {
    // 加载故事数据
    async loadStory() {
      try {
        showLoading('加载中...');
        const result = await api.story.detail(this.storyId);
        const story = result.data;
        
        this.form = {
          title: story.title,
          content: story.content,
          images: story.images || [],
          voiceUrl: story.voiceUrl || '',
          voiceDuration: story.voiceDuration || 0,
          tags: story.tags || [],
          privacy: story.privacy || 1,
        };
        
        hideLoading();
      } catch (error) {
        hideLoading();
        console.error('加载故事失败:', error);
        showError('加载失败');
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

    // 播放语音
    playVoice() {
      if (!this.form.voiceUrl) return;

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
        this.innerAudioContext.src = this.form.voiceUrl;
        this.innerAudioContext.play();
      }
    },

    // 删除语音
    removeVoice() {
      uni.showModal({
        title: '确认删除',
        content: '确定要删除语音吗？',
        success: (res) => {
          if (res.confirm) {
            this.form.voiceUrl = '';
            this.form.voiceDuration = 0;
            if (this.innerAudioContext) {
              this.innerAudioContext.stop();
              this.isPlaying = false;
            }
          }
        },
      });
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
      this.showVoiceInput = false;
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
      this.showVoiceInput = false;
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

    // 取消编辑
    cancel() {
      uni.showModal({
        title: '确认取消',
        content: '确定要取消编辑吗？未保存的内容将丢失',
        success: (res) => {
          if (res.confirm) {
            uni.navigateBack();
          }
        },
      });
    },

    // 保存修改
    async save() {
      if (!this.form.title) {
        showError('请填写标题');
        return;
      }

      if (!this.form.content) {
        showError('请填写内容');
        return;
      }

      try {
        showLoading('保存中...');
        
        await api.story.update(this.storyId, {
          title: this.form.title,
          content: this.form.content,
          images: this.form.images,
          voiceUrl: this.form.voiceUrl,
          voiceDuration: this.form.voiceDuration,
          tags: this.form.tags,
          privacy: this.form.privacy,
        });

        hideLoading();
        showSuccess('保存成功');

        setTimeout(() => {
          uni.navigateBack();
        }, 1000);
      } catch (error) {
        hideLoading();
        console.error('保存失败:', error);
      }
    },
  },
};
</script>

<style lang="scss" scoped>
.edit-page {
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

  .voice-item {
    display: flex;
    align-items: center;
    padding: 24rpx;
    background: #F7F8FA;
    border-radius: 12rpx;
    margin: 32rpx;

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

  .voice-actions-row {
    display: flex;
    justify-content: center;
    gap: 48rpx;
    padding: 0 32rpx 32rpx;

    .voice-remove, .voice-rerecord {
      text-align: center;

      .remove-text {
        font-size: 32rpx;
        color: #FF6B6B;
      }

      .rerecord-text {
        font-size: 32rpx;
        color: #1989FA;
      }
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


