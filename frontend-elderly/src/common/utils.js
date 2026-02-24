/**
 * 工具函数
 */

/**
 * 格式化日期
 * @param {Date|string} date 日期
 * @param {string} format 格式 YYYY-MM-DD HH:mm:ss
 */
export function formatDate(date, format = 'YYYY-MM-DD HH:mm:ss') {
  if (!date) return '';
  
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hour = String(d.getHours()).padStart(2, '0');
  const minute = String(d.getMinutes()).padStart(2, '0');
  const second = String(d.getSeconds()).padStart(2, '0');

  return format
    .replace('YYYY', year)
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hour)
    .replace('mm', minute)
    .replace('ss', second);
}

/**
 * 格式化相对时间
 */
export function formatRelativeTime(date) {
  if (!date) return '';
  
  const now = new Date();
  const target = new Date(date);
  const diff = now.getTime() - target.getTime();
  
  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;
  
  if (diff < minute) {
    return '刚刚';
  } else if (diff < hour) {
    return `${Math.floor(diff / minute)}分钟前`;
  } else if (diff < day) {
    return `${Math.floor(diff / hour)}小时前`;
  } else if (diff < 3 * day) {
    return `${Math.floor(diff / day)}天前`;
  } else {
    return formatDate(date, 'MM-DD');
  }
}

/**
 * 防抖函数
 */
export function debounce(func, wait = 500) {
  let timeout;
  return function(...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      func.apply(this, args);
    }, wait);
  };
}

/**
 * 节流函数
 */
export function throttle(func, wait = 500) {
  let last = 0;
  return function(...args) {
    const now = Date.now();
    if (now - last >= wait) {
      func.apply(this, args);
      last = now;
    }
  };
}

/**
 * 验证手机号
 */
export function validatePhone(phone) {
  return /^1[3-9]\d{9}$/.test(phone);
}

/**
 * 保存用户信息
 */
export function setUserInfo(userInfo) {
  uni.setStorageSync('userInfo', userInfo);
}

/**
 * 获取用户信息
 */
export function getUserInfo() {
  return uni.getStorageSync('userInfo') || null;
}

/**
 * 保存 Token
 */
export function setToken(token) {
  uni.setStorageSync('token', token);
}

/**
 * 获取 Token
 */
export function getToken() {
  return uni.getStorageSync('token') || '';
}

/**
 * 清除用户数据
 */
export function clearUserData() {
  uni.removeStorageSync('token');
  uni.removeStorageSync('userInfo');
}

/**
 * 显示成功提示
 */
export function showSuccess(message) {
  uni.showToast({
    title: message,
    icon: 'success',
    duration: 2000,
  });
}

/**
 * 显示错误提示
 */
export function showError(message) {
  uni.showToast({
    title: message,
    icon: 'none',
    duration: 2000,
  });
}

/**
 * 显示加载中
 */
export function showLoading(title = '加载中...') {
  uni.showLoading({
    title,
    mask: true,
  });
}

/**
 * 隐藏加载中
 */
export function hideLoading() {
  uni.hideLoading();
}

/**
 * 选择图片
 */
export function chooseImage(count = 1) {
  return new Promise((resolve, reject) => {
    uni.chooseImage({
      count,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        resolve(res.tempFilePaths);
      },
      fail: reject,
    });
  });
}

/**
 * 录音
 */
export function startRecord() {
  return new Promise((resolve, reject) => {
    uni.startRecord({
      success: resolve,
      fail: reject,
    });
  });
}

/**
 * 停止录音
 */
export function stopRecord() {
  return new Promise((resolve, reject) => {
    uni.stopRecord({
      success: (res) => {
        resolve(res.tempFilePath);
      },
      fail: reject,
    });
  });
}

// ==================== 乐观更新工具 ====================

/**
 * 全局事件总线（用于跨页面通信）
 */
class EventBus {
  constructor() {
    this.events = {};
  }

  // 订阅事件
  on(event, callback) {
    if (!this.events[event]) {
      this.events[event] = [];
    }
    this.events[event].push(callback);
  }

  // 取消订阅
  off(event, callback) {
    if (!this.events[event]) return;
    if (!callback) {
      delete this.events[event];
      return;
    }
    this.events[event] = this.events[event].filter(cb => cb !== callback);
  }

  // 触发事件
  emit(event, data) {
    if (!this.events[event]) return;
    this.events[event].forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        console.error(`[EventBus] Error in event handler for "${event}":`, error);
      }
    });
  }

  // 清除所有事件
  clear() {
    this.events = {};
  }
}

export const eventBus = new EventBus();

/**
 * 乐观更新管理器
 * 用于在API请求前立即更新UI，提升用户体验
 */
class OptimisticUpdateManager {
  constructor() {
    this.pendingUpdates = new Map(); // 记录待确认的更新
    this.updateId = 0;
  }

  /**
   * 执行乐观更新
   * @param {Function} apiCall - API调用函数
   * @param {Object} options - 配置选项
   * @returns {Promise}
   */
  async execute(apiCall, options = {}) {
    const {
      onOptimistic,      // 乐观更新函数（立即执行）
      onSuccess,         // 成功回调
      onError,           // 失败回调（需要回滚）
      onFinally,         // 最终回调
      showLoading: loadingOption = false, // 是否显示loading（改名避免冲突）
      successMessage,    // 成功提示
      errorMessage,      // 错误提示
    } = options;

    const updateId = ++this.updateId;

    try {
      // 1. 立即执行乐观更新
      if (onOptimistic) {
        const optimisticData = await onOptimistic();
        this.pendingUpdates.set(updateId, {
          optimisticData,
          timestamp: Date.now(),
        });
      }

      // 2. 显示loading（如果需要）
      if (loadingOption) {
        const loadingText = typeof loadingOption === 'string' ? loadingOption : '处理中...';
        uni.showLoading({ title: loadingText, mask: true });
      }

      // 3. 调用API
      const result = await apiCall();

      // 4. API成功，确认更新
      this.pendingUpdates.delete(updateId);

      if (onSuccess) {
        await onSuccess(result);
      }

      if (loadingOption) {
        uni.hideLoading();
      }

      if (successMessage) {
        uni.showToast({
          title: successMessage,
          icon: 'success',
          duration: 2000,
        });
      }

      return result;

    } catch (error) {
      console.error('[OptimisticUpdate] API call failed:', error);

      // 5. API失败，回滚更新
      this.pendingUpdates.delete(updateId);

      if (onError) {
        await onError(error);
      }

      if (loadingOption) {
        uni.hideLoading();
      }

      if (errorMessage) {
        const errMsg = typeof errorMessage === 'string' ? errorMessage : error.message;
        uni.showToast({
          title: errMsg,
          icon: 'none',
          duration: 2000,
        });
      }

      throw error;

    } finally {
      if (onFinally) {
        await onFinally();
      }
    }
  }

  /**
   * 清理过期的待确认更新（超过30秒）
   */
  cleanup() {
    const now = Date.now();
    const timeout = 30000; // 30秒

    for (const [id, update] of this.pendingUpdates.entries()) {
      if (now - update.timestamp > timeout) {
        this.pendingUpdates.delete(id);
      }
    }
  }

  /**
   * 获取所有待确认的更新
   */
  getPendingUpdates() {
    return Array.from(this.pendingUpdates.values());
  }
}

export const optimisticManager = new OptimisticUpdateManager();

// 定期清理过期的待确认更新
setInterval(() => {
  optimisticManager.cleanup();
}, 60000); // 每分钟清理一次

/**
 * 便捷的乐观更新函数
 * @param {Function} apiCall - API调用
 * @param {Object} options - 配置
 */
export async function optimisticUpdate(apiCall, options) {
  return optimisticManager.execute(apiCall, options);
}

/**
 * 列表数据乐观更新辅助函数
 */
export const listOptimistic = {
  /**
   * 添加项到列表开头
   */
  add(list, item, idField = 'id') {
    // 给临时项添加特殊标记
    const tempItem = {
      ...item,
      [idField]: item[idField] || `temp_${Date.now()}`,
      _isOptimistic: true,
      _timestamp: Date.now(),
    };
    return [tempItem, ...list];
  },

  /**
   * 从列表中移除项
   */
  remove(list, itemId, idField = 'id') {
    return list.filter(item => item[idField] !== itemId);
  },

  /**
   * 更新列表中的项
   */
  update(list, itemId, updates, idField = 'id') {
    return list.map(item => 
      item[idField] === itemId 
        ? { ...item, ...updates, _isOptimistic: true, _timestamp: Date.now() }
        : item
    );
  },

  /**
   * 确认乐观更新（用真实数据替换临时数据）
   */
  confirm(list, tempId, realItem, idField = 'id') {
    return list.map(item => {
      if (item[idField] === tempId) {
        return { ...realItem, _isOptimistic: false };
      }
      return item;
    });
  },

  /**
   * 回滚乐观更新（移除临时项）
   */
  rollback(list, itemId, idField = 'id') {
    return list.filter(item => item[idField] !== itemId);
  },
};

/**
 * 数值乐观更新辅助函数
 */
export const counterOptimistic = {
  /**
   * 增加计数
   */
  increment(value, amount = 1) {
    return value + amount;
  },

  /**
   * 减少计数
   */
  decrement(value, amount = 1) {
    return Math.max(0, value - amount);
  },

  /**
   * 回滚计数
   */
  rollback(currentValue, amount, isIncrement) {
    return isIncrement ? currentValue - amount : currentValue + amount;
  },
};

// ==================== 事件定义（用于跨页面通信）====================

export const EVENTS = {
  // 故事相关
  STORY_CREATED: 'story:created',       // 故事创建
  STORY_UPDATED: 'story:updated',       // 故事更新
  STORY_DELETED: 'story:deleted',       // 故事删除
  STORY_LIKED: 'story:liked',           // 故事点赞
  
  // 健康记录相关
  HEALTH_RECORD_CREATED: 'health:record:created',   // 健康记录创建
  HEALTH_RECORD_DELETED: 'health:record:deleted',   // 健康记录删除
  HEALTH_STATS_UPDATED: 'health:stats:updated',     // 健康统计更新
  
  // 用药管理相关
  MEDICINE_ADDED: 'medicine:added',           // 添加药品
  MEDICINE_UPDATED: 'medicine:updated',       // 更新药品
  MEDICINE_DELETED: 'medicine:deleted',       // 删除药品
  MEDICINE_TAKEN: 'medicine:taken',           // 用药打卡
  
  // 通用刷新事件
  REFRESH_REQUESTED: 'refresh:requested',     // 请求刷新
};

/**
 * 页面刷新标记管理
 * 用于标记页面需要刷新，当页面onShow时检查并刷新
 */
class RefreshManager {
  constructor() {
    this.needsRefresh = new Set();
  }

  /**
   * 标记页面需要刷新
   */
  markNeedsRefresh(pagePath) {
    this.needsRefresh.add(pagePath);
  }

  /**
   * 检查并清除刷新标记
   */
  checkAndClear(pagePath) {
    const needs = this.needsRefresh.has(pagePath);
    this.needsRefresh.delete(pagePath);
    return needs;
  }

  /**
   * 清除所有刷新标记
   */
  clearAll() {
    this.needsRefresh.clear();
  }
}

export const refreshManager = new RefreshManager();
