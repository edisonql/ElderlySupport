<template>
  <view class="voice-input">
    <!-- 语音录入按钮 -->
    <view v-if="!isRecording && !voiceUrl" class="record-btn" @click="startRecord">
      <view class="btn-icon">🎤</view>
      <text class="btn-text">按住录音</text>
    </view>

    <!-- 正在录音 -->
    <view v-if="isRecording" class="recording-state">
      <view class="recording-animation">
        <view class="wave wave-1"></view>
        <view class="wave wave-2"></view>
        <view class="wave wave-3"></view>
      </view>
      <text class="recording-text">正在录音... {{ recordDuration }}秒</text>
      <button class="stop-btn" @click="stopRecord">停止录音</button>
    </view>

    <!-- 已录制语音 -->
    <view v-if="voiceUrl && !isRecording" class="voice-preview">
      <view class="voice-info" @click="playVoice">
        <text class="voice-icon">{{ isPlaying ? '🔊' : '🎤' }}</text>
        <text class="voice-text">{{ isPlaying ? '播放中...' : '点击播放语音' }}</text>
        <text class="voice-duration">{{ duration }}秒</text>
      </view>
      
      <view class="voice-actions">
        <button class="action-btn secondary" @click="reRecord">重新录制</button>
        <button 
          v-if="!isConverting" 
          class="action-btn primary" 
          @click="convertToText"
        >
          转为文字
        </button>
        <button v-else class="action-btn primary" disabled>
          转换中...
        </button>
      </view>
    </view>

    <!-- 转换后的文字 -->
    <view v-if="convertedText" class="converted-text">
      <view class="text-header">
        <text class="header-title">识别结果</text>
        <text class="edit-btn" @click="editText">编辑</text>
      </view>
      <view v-if="!isEditingText" class="text-content">
        <text>{{ convertedText }}</text>
      </view>
      <textarea 
        v-else
        class="text-editor"
        v-model="convertedText"
        auto-height
      />
      <view class="text-actions">
        <button 
          v-if="!isEditingText" 
          class="action-btn primary" 
          @click="useText"
        >
          使用文字
        </button>
        <button 
          v-else 
          class="action-btn primary" 
          @click="saveText"
        >
          保存修改
        </button>
      </view>
    </view>
  </view>
</template>

<script>
import api from '@/common/api.js';
import { showError, showSuccess, showLoading, hideLoading } from '@/common/utils.js';

export default {
  name: 'VoiceInput',
  
  props: {
    // 最大录音时长(秒)
    maxDuration: {
      type: Number,
      default: 60,
    },
  },

  data() {
    return {
      isRecording: false,
      recordDuration: 0,
      voiceUrl: '',
      duration: 0,
      isPlaying: false,
      isConverting: false,
      convertedText: '',
      isEditingText: false,
      recorderManager: null,
      innerAudioContext: null,
      recordTimer: null,
    };
  },

  mounted() {
    // 初始化录音管理器
    this.recorderManager = uni.getRecorderManager();
    
    this.recorderManager.onStart(() => {
      console.log('开始录音');
      this.startTimer();
    });

    this.recorderManager.onStop((res) => {
      console.log('录音结束', res);
      this.stopTimer();
      this.handleRecordStop(res);
    });

    this.recorderManager.onError((err) => {
      console.error('录音错误', err);
      this.isRecording = false;
      this.stopTimer();
      showError('录音失败，请检查麦克风权限');
    });
  },

  beforeUnmount() {
    // 清理资源
    this.stopTimer();
    if (this.innerAudioContext) {
      this.innerAudioContext.destroy();
    }
  },

  methods: {
    // 开始录音
    startRecord() {
      // 检查录音管理器是否已初始化
      if (!this.recorderManager) {
        console.error('录音管理器未初始化');
        this.recorderManager = uni.getRecorderManager();
        
        // 重新绑定事件
        this.recorderManager.onStart(() => {
          console.log('开始录音');
          this.startTimer();
        });

        this.recorderManager.onStop((res) => {
          console.log('录音结束', res);
          this.stopTimer();
          this.handleRecordStop(res);
        });

        this.recorderManager.onError((err) => {
          console.error('录音错误', err);
          this.isRecording = false;
          this.stopTimer();
          showError('录音失败，请检查麦克风权限');
        });
      }
      
      // 检查权限
      uni.authorize({
        scope: 'scope.record',
        success: () => {
          this.isRecording = true;
          this.recordDuration = 0;
          
          this.recorderManager.start({
            duration: this.maxDuration * 1000,
            sampleRate: 16000,
            numberOfChannels: 1,
            encodeBitRate: 96000,
            format: 'mp3',
          });
        },
        fail: () => {
          showError('需要麦克风权限才能录音');
          uni.openSetting();
        },
      });
    },

    // 停止录音
    stopRecord() {
      if (this.recorderManager) {
        this.recorderManager.stop();
      }
    },

    // 开始计时
    startTimer() {
      this.recordTimer = setInterval(() => {
        this.recordDuration++;
        if (this.recordDuration >= this.maxDuration) {
          this.stopRecord();
        }
      }, 1000);
    },

    // 停止计时
    stopTimer() {
      if (this.recordTimer) {
        clearInterval(this.recordTimer);
        this.recordTimer = null;
      }
    },

    // 处理录音结束
    async handleRecordStop(res) {
      this.isRecording = false;
      this.duration = Math.floor(res.duration / 1000);

      if (this.duration < 1) {
        showError('录音时间太短');
        return;
      }

      try {
        showLoading('上传中...');
        
        // 上传语音文件
        const uploadResult = await api.upload.voice(res.tempFilePath);
        this.voiceUrl = uploadResult.data.url;
        
        hideLoading();
        showSuccess('录音成功');
        
        // 触发事件
        this.$emit('record', {
          url: this.voiceUrl,
          duration: this.duration,
        });
      } catch (error) {
        hideLoading();
        console.error('上传失败:', error);
        showError('上传失败');
      }
    },

    // 重新录制
    reRecord() {
      uni.showModal({
        title: '确认重新录制',
        content: '重新录制将丢失当前录音',
        success: (res) => {
          if (res.confirm) {
            this.voiceUrl = '';
            this.duration = 0;
            this.convertedText = '';
            this.isEditingText = false;
            if (this.innerAudioContext) {
              this.innerAudioContext.stop();
              this.isPlaying = false;
            }
          }
        },
      });
    },

    // 播放语音
    playVoice() {
      if (!this.voiceUrl) return;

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
        this.innerAudioContext.src = this.voiceUrl;
        this.innerAudioContext.play();
      }
    },

    // 转换为文字
    async convertToText() {
      try {
        this.isConverting = true;
        showLoading('识别中...');
        
        const result = await api.ai.voiceToText(this.voiceUrl);
        this.convertedText = result.data.text;
        
        hideLoading();
        showSuccess('识别成功');
      } catch (error) {
        hideLoading();
        console.error('识别失败:', error);
        showError('识别失败，请重试');
      } finally {
        this.isConverting = false;
      }
    },

    // 编辑文字
    editText() {
      this.isEditingText = true;
    },

    // 保存修改
    saveText() {
      this.isEditingText = false;
      showSuccess('修改已保存');
    },

    // 使用文字
    useText() {
      this.$emit('convert', {
        text: this.convertedText,
        voiceUrl: this.voiceUrl,
        duration: this.duration,
      });
      showSuccess('已添加到内容');
    },
  },
};
</script>

<style lang="scss" scoped>
.voice-input {
  padding: 32rpx;
  background: #FFFFFF;
}

.record-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80rpx 0;
  border: 2rpx dashed #DCDCDC;
  border-radius: 16rpx;
  background: #F7F8FA;

  .btn-icon {
    font-size: 96rpx;
    margin-bottom: 24rpx;
  }

  .btn-text {
    font-size: 32rpx;
    color: #666666;
  }
}

.recording-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 60rpx 0;

  .recording-animation {
    position: relative;
    width: 160rpx;
    height: 160rpx;
    margin-bottom: 40rpx;

    .wave {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      border-radius: 50%;
      border: 4rpx solid #FF6B6B;
      animation: wave-animation 1.5s ease-out infinite;

      &.wave-1 {
        animation-delay: 0s;
      }

      &.wave-2 {
        animation-delay: 0.5s;
      }

      &.wave-3 {
        animation-delay: 1s;
      }
    }
  }

  .recording-text {
    font-size: 36rpx;
    color: #FF6B6B;
    margin-bottom: 40rpx;
  }

  .stop-btn {
    width: 240rpx;
    height: 88rpx;
    line-height: 88rpx;
    font-size: 36rpx;
    color: #FFFFFF;
    background: #FF6B6B;
    border-radius: 44rpx;
    border: none;
  }
}

@keyframes wave-animation {
  0% {
    width: 0;
    height: 0;
    opacity: 1;
  }
  100% {
    width: 160rpx;
    height: 160rpx;
    opacity: 0;
  }
}

.voice-preview {
  .voice-info {
    display: flex;
    align-items: center;
    padding: 32rpx;
    background: #F7F8FA;
    border-radius: 16rpx;
    margin-bottom: 24rpx;

    .voice-icon {
      font-size: 64rpx;
      margin-right: 24rpx;
    }

    .voice-text {
      flex: 1;
      font-size: 36rpx;
      color: #666666;
    }

    .voice-duration {
      font-size: 32rpx;
      color: #999999;
    }
  }

  .voice-actions {
    display: flex;
    gap: 24rpx;

    .action-btn {
      flex: 1;
      height: 88rpx;
      line-height: 88rpx;
      font-size: 36rpx;
      border-radius: 44rpx;
      border: none;

      &.secondary {
        color: #666666;
        background: #F7F8FA;
      }

      &.primary {
        color: #FFFFFF;
        background: #1989FA;

        &:disabled {
          background: #CCCCCC;
        }
      }
    }
  }
}

.converted-text {
  margin-top: 32rpx;
  padding: 32rpx;
  background: #F7F8FA;
  border-radius: 16rpx;

  .text-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 24rpx;

    .header-title {
      font-size: 36rpx;
      font-weight: 500;
      color: #333333;
    }

    .edit-btn {
      font-size: 32rpx;
      color: #1989FA;
    }
  }

  .text-content {
    font-size: 36rpx;
    color: #666666;
    line-height: 1.8;
    margin-bottom: 24rpx;
  }

  .text-editor {
    width: 100%;
    min-height: 200rpx;
    font-size: 36rpx;
    color: #333333;
    line-height: 1.8;
    padding: 24rpx;
    background: #FFFFFF;
    border-radius: 12rpx;
    margin-bottom: 24rpx;
  }

  .text-actions {
    .action-btn {
      width: 100%;
      height: 88rpx;
      line-height: 88rpx;
      font-size: 36rpx;
      border-radius: 44rpx;
      border: none;

      &.primary {
        color: #FFFFFF;
        background: #1989FA;
      }
    }
  }
}
</style>


