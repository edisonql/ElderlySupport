/**
 * API 请求封装
 */

// API 基础地址（Vite 构建时替换，避免小程序运行时访问全局 process）
const BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? 'http://localhost:3001/api/v1' : 'https://api.elderlycare.com/api/v1');

/**
 * 发起请求
 */
function request(url, options = {}) {
  return new Promise((resolve, reject) => {
    // 获取 Token
    const token = uni.getStorageSync('token');

    // 设置请求头
    const header = {
      'Content-Type': 'application/json',
      ...options.header,
    };

    if (token) {
      header.Authorization = `Bearer ${token}`;
    }

    uni.request({
      url: `${BASE_URL}${url}`,
      method: options.method || 'GET',
      data: options.data,
      header,
      timeout: 15000,
      success: (res) => {
        if (res.statusCode === 200 || res.statusCode === 201) {
          resolve(res.data);
        } else if (res.statusCode === 401) {
          // Token 过期，跳转到登录页
          uni.removeStorageSync('token');
          uni.removeStorageSync('userInfo');
          uni.reLaunch({
            url: '/pages/login/login',
          });
          reject(new Error('请重新登录'));
        } else {
          // 处理错误消息，确保是字符串
          let message = '请求失败';
          if (res.data.message) {
            if (Array.isArray(res.data.message)) {
              message = res.data.message[0] || '请求失败';
            } else {
              message = String(res.data.message);
            }
          }

          uni.showToast({
            title: message,
            icon: 'none',
            duration: 2000,
          });
          reject(new Error(message));
        }
      },
      fail: (err) => {
        console.error('请求失败:', err);
        uni.showToast({
          title: '网络连接失败',
          icon: 'none',
          duration: 2000,
        });
        reject(err);
      },
    });
  });
}

/**
 * GET 请求
 */
export function get(url, params) {
  let queryString = '';
  if (params) {
    queryString = '?' + Object.keys(params)
      .map(key => `${key}=${encodeURIComponent(params[key])}`)
      .join('&');
  }
  return request(url + queryString);
}

/**
 * POST 请求
 */
export function post(url, data) {
  return request(url, {
    method: 'POST',
    data,
  });
}

/**
 * PUT 请求
 */
export function put(url, data) {
  return request(url, {
    method: 'PUT',
    data,
  });
}

/**
 * PATCH 请求
 */
export function patch(url, data) {
  return request(url, {
    method: 'PATCH',
    data,
  });
}

/**
 * DELETE 请求
 */
export function del(url) {
  return request(url, {
    method: 'DELETE',
  });
}

/**
 * 上传文件
 */
export function upload(url, filePath, fileType = 'image') {
  return new Promise((resolve, reject) => {
    const token = uni.getStorageSync('token');

    uni.uploadFile({
      url: `${BASE_URL}${url}`,
      filePath,
      name: 'file',
      header: {
        Authorization: `Bearer ${token}`,
      },
      success: (res) => {
        if (res.statusCode === 200) {
          const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
          resolve(data);
        } else {
          reject(new Error('上传失败'));
        }
      },
      fail: reject,
    });
  });
}

// 导出 API 模块
export default {
  // 认证
  auth: {
    sendCode: (phone) => post('/auth/send-code', { phone }),
    register: (data) => post('/auth/register', data),
    login: (data) => post('/auth/login', data),
  },

  // 故事
  story: {
    list: (params) => get('/stories', params),
    detail: (id) => get(`/stories/${id}`),
    create: (data) => post('/stories', data),
    update: (id, data) => patch(`/stories/${id}`, data),
    delete: (id) => del(`/stories/${id}`),
    like: (id) => post(`/stories/${id}/like`),
    unlike: (id) => del(`/stories/${id}/like`),
    comments: (id, params) => get(`/stories/${id}/comments`, params),
    addComment: (id, data) => post(`/stories/${id}/comments`, data),
    likeComment: (storyId, commentId) => post(`/stories/${storyId}/comments/${commentId}/like`),
  },

  // AI 对话
  ai: {
    chat: (data) => post('/ai/chat', data),
    conversations: (params) => get('/ai/conversations', params),
    conversationDetail: (id) => get(`/ai/conversations/${id}`),
    endConversation: (id) => post(`/ai/conversations/${id}/end`),
    voiceToText: (voiceUrl) => post('/ai/voice-to-text', { voiceUrl }),
  },

  // AI故事服务（智能润色/自传生成/视频）
  storyAi: {
    polish: (data) => post('/stories/ai/polish', data),
    generateAutobiography: (data) => post('/stories/ai/autobiography', data),
    getAutobiographies: (params) => get('/stories/ai/autobiographies', params),
    getAutobiographyDetail: (id) => get(`/stories/ai/autobiographies/${id}`),
    deleteAutobiography: (id) => del(`/stories/ai/autobiographies/${id}`),
    generateVideo: (data) => post('/stories/ai/video', data),
    generateAudio: (data) => post('/stories/ai/audio', data),
  },

  // 健康
  health: {
    records: {
      list: (params) => get('/health/records', params),
      detail: (id) => get(`/health/records/${id}`),
      create: (data) => post('/health/records', data),
      delete: (id) => del(`/health/records/${id}`),
    },
    stats: (days) => get('/health/stats', { days }),
    medicines: {
      list: () => get('/health/medicines'),
      create: (data) => post('/health/medicines', data),
      update: (id, data) => patch(`/health/medicines/${id}`, data),
      delete: (id) => del(`/health/medicines/${id}`),
    },
    medicineRecords: {
      list: (params) => get('/health/medicine-records', params),
      create: (data) => post('/health/medicine-records', data),
    },
    reminders: () => get('/health/reminders/today'),
  },

  // 社交圈子
  social: {
    groups: {
      list: (params) => get('/groups', params),
      detail: (id) => get(`/groups/${id}`),
      join: (id, data) => post(`/groups/${id}/join`, data || {}),
      members: (id) => get(`/groups/${id}/members`),
      posts: {
        list: (groupId, params) => get(`/groups/${groupId}/posts`, params),
        create: (groupId, data) => post(`/groups/${groupId}/posts`, data),
        like: (groupId, postId) => post(`/groups/${groupId}/posts/${postId}/like`),
        comments: (groupId, postId, params) => get(`/groups/${groupId}/posts/${postId}/comments`, params),
        addComment: (groupId, postId, data) => post(`/groups/${groupId}/posts/${postId}/comments`, data),
      },
    },
    activities: {
      list: (params) => get('/activities', params),
      detail: (id) => get(`/activities/${id}`),
      join: (id) => post(`/activities/${id}/join`),
    },
    friends: {
      list: (params) => get('/friends', params),
      requests: () => get('/friends/requests'),
      request: (data) => post('/friends/request', data),
      approve: (id) => post(`/friends/${id}/approve`),
      reject: (id) => post(`/friends/${id}/reject`),
      remove: (friendId) => del(`/friends/${friendId}`),
      messages: (friendId, params) => get(`/friends/${friendId}/messages`, params),
      send: (friendId, data) => post(`/friends/${friendId}/messages`, data),
      listUnread: () => get('/friends/unread'),
      search: (keyword) => get('/friends/search', { keyword }),
    },
    moments: {
      list: (params) => get('/moments', params),
      mine: (params) => get('/moments/mine', params),
      create: (data) => post('/moments', data),
      like: (id) => post(`/moments/${id}/like`),
      unlike: (id) => del(`/moments/${id}/like`),
      comments: (id, params) => get(`/moments/${id}/comments`, params),
      addComment: (id, data) => post(`/moments/${id}/comments`, data),
    },
  },

  // 用户
  user: {
    profile: () => get('/user/profile'),
    updateProfile: (data) => put('/user/profile', data),
    settings: (data) => put('/user/settings', data),
    family: () => get('/user/family'),
    addFamily: (data) => post('/user/family', data),
    updateFamily: (id, data) => put(`/user/family/${id}`, data),
    removeFamily: (id) => del(`/user/family/${id}`),
  },

  // 订单与服务
  order: {
    services: (params) => get('/order/services', params),
    buyService: (data) => post('/order/buy-service', data),
    confirmPayment: (data) => post('/order/payment/confirm', data),
    list: (params) => get('/order/list', params),
    detail: (id) => get(`/order/${id}`),
    cancel: (id, data) => post(`/order/${id}/cancel`, data || {}),
  },

  // 文件上传
  upload: {
    image: (filePath) => upload('/upload/image', filePath, 'image'),
    voice: (filePath) => upload('/upload/voice', filePath, 'audio'),
    audio: (filePath) => upload('/upload/audio', filePath, 'audio'),
    video: (filePath) => upload('/upload/video', filePath, 'video'),
    token: (fileType) => post('/upload/token', { fileType }),
    remove: (url) => del(`/upload/file?url=${encodeURIComponent(url)}`),
  },
};

