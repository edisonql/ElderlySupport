<script setup>
import { onLaunch, onShow, onHide } from '@dcloudio/uni-app';

onLaunch(() => {
  console.log('App Launch');
});

onShow(() => {
  console.log('App Show');
});

onHide(() => {
  console.log('App Hide');
});
</script>

<style lang="scss">
/* 暂时注释掉 uview-plus 样式，避免 Sass 变量错误 */
/* @import 'uview-plus/index.scss'; */

/* 全局样式 */
page {
  background-color: #F5F5F5;
  font-size: 32rpx;
  color: #333333;
  line-height: 1.6;
}

/* 适老化全局样式 */
.elder-text {
  font-size: 36rpx;
  font-weight: 500;
}

.elder-button {
  height: 100rpx !important;
  font-size: 36rpx !important;
  font-weight: bold !important;
}

.elder-card {
  border-radius: 16rpx;
  padding: 32rpx;
  background: #FFFFFF;
  margin-bottom: 24rpx;
}
</style>

