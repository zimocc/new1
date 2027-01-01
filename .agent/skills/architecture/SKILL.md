# 🏗️ 技术架构 (ARCHITECTURE)

## 一、技术栈

| 层面 | 技术 | 版本 |
|------|------|------|
| 前端框架 | Vue 3 (Composition API + `<script setup>`) | ^3.5.31 |
| 构建工具 | Vite | ^8.0.3 |
| 状态管理 | Pinia | ^3.0.4 |
| 路由 | Vue Router | ^5.0.4 |
| 数据转换 | SheetJS (xlsx) | ^0.18.5 |
| 部署平台 | Cloudflare Pages + Functions | — |
| Node 要求 | ^20.19.0 \|\| >=22.12.0 | — |

---

## 二、目录结构

```
new1/
├── index.html                   # SPA 入口 HTML
├── vite.config.js               # Vite 配置（含 4 个 TTS 代理规则）
├── package.json
├── .gitignore
│
├── src/
│   ├── main.js                  # Vue 应用挂载入口
│   ├── App.vue                  # 主卡、词表、口音偏好和听写控制
│   ├── SettingsPage.vue         # 背景选择、学习偏好、发音缓存统计和清除确认
│   ├── backgrounds.js           # 背景选项及选择的保存和恢复
│   ├── backgrounds.css          # 学习页背景适配和缩略图配置
│   ├── assets/backgrounds/      # 四款 SVG 背景原稿及其自适应版
│   ├── preferences.js           # 学习进度和偏好的本地读写
│   ├── speech.js                # 共用播放器和按口音选择的降级顺序
│   ├── speechCache.js           # 用 IndexedDB 持久化已播放的发音音频
│   ├── router/
│   │   └── index.js             # Vue Router（当前无实际路由，SPA 单页）
│   ├── stores/
│   │   └── counter.js           # Pinia Store 模板（未实际使用）
│   └── data/
│       ├── britishPhonetics.js   # 各教材共用的英式音标词库
│       ├── nce1.js              # 新概念英语一册词汇数据
│       ├── 1Ans.js              # 一年级上册(新启航)
│       ├── 1Bns.js              # 一年级下册(新启航)
│       ├── 2Ans.js              # 二年级上册(新启航)
│       ├── 2Bns.js              # 二年级下册(新启航)
│       ├── 3A.js                # 三年级上册(人教PEP)
│       ├── 3B.js                # 三年级下册(人教PEP)
│       ├── 4A.js                # 四年级上册(人教PEP)
│       ├── 4B.js                # 四年级下册(人教PEP)，含 Numbers 附录
│       ├── NCE/                 # 新概念 Excel 原始数据
│       ├── primary-school-new-start/  # 小学新启航 Excel 原始数据
│       ├── primary-school-peb/        # 小学人教PEP Excel 原始数据
│       └── generate-data/       # 数据转换脚本
│           ├── convertCsv.js    # CSV → JS 转换器
│           ├── convertExcel.js  # Excel → JS 转换器（Lesson 模式）
│           └── convertExcelUnit.js  # Excel → JS 转换器（Unit 模式）
│
├── shared/
│   └── tts.js                   # 开发与生产共用的 TTS 上游配置和请求改写
├── functions/
│   └── api/                     # Cloudflare Pages Functions
│       ├── tts.js               # 百度翻译 TTS 代理
│       ├── youdao.js            # 有道词典 TTS 代理
│       ├── google.js            # Google 牛津静态音频代理
│       └── google_dy.js         # Google 动态翻译 TTS 代理
│
├── public/
│   ├── favicon.ico
│   └── favicon1.ico
│
└── dist/                        # 构建产物（.gitignore）
```

---

## 三、架构特征

### 3.1 学习页与设置页

`src/App.vue` 集中管理页面状态、模板和样式。主卡和词表共用 `getPhonetic(item)`，美式读取教材的 `phoneticSymbol`，英式调用 `src/data/britishPhonetics.js` 的 `getBritishPhonetic(item)`，按教材原词形查找，必要时用词性或原音标区分读音。

`src/SettingsPage.vue` 通过原生 `dialog.showModal()` 打开设置。学习页保持挂载，沿用 `anyModalOpen` 锁定背景滚动。背景通过 `v-model:background` 绑定到 `App.vue` 的 `useBackground()`，切换时更新根元素的 `data-background`。口音、自动发音和自动显示答案复用学习页的 `toggleAccent`、`toggleAutoPlay` 和 `toggleAutoAnswer`。

设置页调用共用播放器的 `getCacheInfo()` 显示缓存条数和字节数。只有确认后才由 `App.vue` 先调用 `stopDictation()` 停止听写和播放，再调用 `speechPlayer.clearCache()` 清空发音缓存。

**后续拆分建议**:
- 若功能增长，可抽取: `WordCard.vue`, `DictationController.vue`, `LessonModal.vue`, `TextbookModal.vue`, `HelpModal.vue`

### 3.2 无实际路由

`Vue Router` 已集成但 `routes: []` 为空。当前为纯 SPA 单页，所有导航通过组件内 `ref` 状态切换。

### 3.3 Pinia Store 未实际使用

`stores/counter.js` 为脚手架默认生成，未在业务中使用。所有状态通过 `<script setup>` 中的 `ref/computed` 管理。

### 3.4 双环境 TTS 代理

| 环境 | 代理实现 |
|------|----------|
| 本地开发 | `vite.config.js` 根据 `ttsServices` 生成完整路径匹配的 `server.proxy` 规则 |
| 线上生产 | `functions/api/*.js` 调用 `createTtsHandler` 生成 Cloudflare Pages Functions 处理函数 |

两个环境共用 `shared/tts.js` 中的上游地址、请求头和参数改写规则，提供 `/api/tts`、`/api/youdao`、`/api/google` 和 `/api/google_dy`。

---

## 四、关键设计决策

1. **共用播放器**：`src/App.vue` 调用 `src/speech.js` 的 `createSpeechPlayer` 创建播放器。手动朗读、词表试听、自动发音和听写复用同一个 `Audio` 实例，切换口音时可中断并替换当前播放。
   播放器按口音和去除首尾空白的原文查询本地缓存。命中时直接播放音频 `Blob`，未命中或音频损坏时按原顺序请求音源。完整播放后才缓存不超过 512 KiB 的音频，存储不可用时仍可在线朗读。
2. **相对路径 base**: `vite.config.js` 中 `base: './'`，兼容 Cloudflare Pages 子目录部署和 Live Server 本地预览。
3. **LocalStorage 持久化**：每套教材的进度分别保存在 `${textbookId}_progress_lesson` 和 `${textbookId}_progress_word`。所有教材共用 `pronunciation_accent`（默认英式 `uk`，保留已选美式 `us`）、`auto_play_enabled`（自动发音）、`auto_show_answer_enabled`（自动显示答案，默认关闭）和 `study_background`（默认晴空纸飞机 `sky`）。两个开关独立保存。浏览器禁用本地存储时，本次学习仍可切换偏好。
4. **LAN 访问**: `server.host: '0.0.0.0'`，允许手机等局域网设备通过 IP 直接访问开发服务器测试。
5. **教材附录**：独立附录以 `{ unit: '附录', name: 'Numbers', words: [...] }` 追加到教材数组末尾。仅统计正式课数时排除附录。选课、切词、听写和进度恢复均使用完整数组的下标，维护时保留原单元顺序。
