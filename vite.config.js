import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

import { ttsServices } from './shared/tts.js'

const proxy = {}
for (const [name, service] of Object.entries(ttsServices)) {
  // Vite 默认按前缀匹配，需限定完整路由，以免 google 抢先匹配 google_dy。
  proxy[`^/api/${name}(?:\\?|$)`] = {
    ...service,
    changeOrigin: true,
    configure(server) {
      // Google 动态语音会拒绝携带本地页面 Referer 的请求，与 Pages 一样省略它。
      if (name === 'google_dy') {
        server.on('proxyReq', request => request.removeHeader('referer'))
      }
    },
    bypass(req, res) {
      if (!service.rewrite(req.url)) {
        res.writeHead(400).end('Missing text')
        return req.url
      }
    },
  }
}

export default defineConfig({
  base: './', // 使用相对路径，兼容 Live Server 和子目录部署
  server: {
    host: '0.0.0.0', // 允许局域网设备通过 IP 访问
    proxy,
  },
  plugins: [
    vue(),
    vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
})
