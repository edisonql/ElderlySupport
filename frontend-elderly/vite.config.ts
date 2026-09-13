import { defineConfig } from 'vite'
import uni from '@dcloudio/vite-plugin-uni'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [uni()],
  
  // ✅ 解决真机调试堆栈溢出问题
  build: {
    target: 'es2015',
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: false,
        drop_debugger: false,
        pure_funcs: [], // 不移除任何函数调用
      }
    },
    // 避免循环依赖导致的堆栈溢出
    rollupOptions: {
      output: {
        manualChunks: undefined,
      },
    },
  },
  
  // 优化依赖预构建
  optimizeDeps: {
    exclude: ['vue', '@dcloudio/uni-app'],
  },
  
  server: {
    port: 8080,
    host: '0.0.0.0',
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '')
      }
    }
  }
})

