/**
 * 适老化主题配置
 * 针对老年人视觉和操作习惯优化
 */
export default {
  // 字体大小（单位：rpx）
  fontSize: {
    small: 32,      // 小字：辅助信息
    normal: 36,     // 正常：普通文字
    large: 40,      // 大字：重要内容
    xlarge: 48,     // 特大：标题
    xxlarge: 56,    // 超大：主标题
  },

  // 颜色系统（高对比度）
  colors: {
    primary: '#1989FA',     // 主色：蓝色（清晰易辨）
    success: '#07C160',     // 成功：绿色
    warning: '#FFA940',     // 警告：橙色
    error: '#EE0A24',       // 错误：红色
    
    // 文字颜色
    textPrimary: '#333333',      // 主要文字（加深）
    textSecondary: '#666666',    // 次要文字
    textPlaceholder: '#999999',  // 占位文字
    textDisabled: '#CCCCCC',     // 禁用文字
    
    // 背景颜色
    bgPage: '#F7F8FA',           // 页面背景
    bgCard: '#FFFFFF',           // 卡片背景
    bgGray: '#F2F3F5',           // 灰色背景
    
    // 边框颜色
    border: '#EBEDF0',           // 边框
    divider: '#E5E5E5',          // 分割线
  },

  // 间距系统（加大间距，方便点击）
  spacing: {
    xs: 8,       // 4rpx -> 8rpx
    sm: 16,      // 8rpx -> 16rpx
    md: 24,      // 12rpx -> 24rpx
    lg: 32,      // 16rpx -> 32rpx
    xl: 48,      // 24rpx -> 48rpx
    xxl: 64,     // 32rpx -> 64rpx
  },

  // 圆角
  borderRadius: {
    sm: 8,
    md: 16,
    lg: 24,
    full: 9999,
  },

  // 按钮尺寸（加大触控区域）
  button: {
    height: {
      small: 72,     // 普通按钮最小高度 72rpx
      normal: 88,    // 标准按钮 88rpx
      large: 96,     // 大按钮 96rpx
    },
    padding: {
      horizontal: 32,
      vertical: 16,
    },
  },

  // 图标尺寸
  icon: {
    small: 40,
    normal: 48,
    large: 64,
    xlarge: 80,
  },

  // 阴影
  shadow: {
    sm: '0 2rpx 8rpx rgba(0, 0, 0, 0.08)',
    md: '0 4rpx 16rpx rgba(0, 0, 0, 0.10)',
    lg: '0 8rpx 24rpx rgba(0, 0, 0, 0.12)',
  },
};

