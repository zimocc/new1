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
│   ├── App.vue                  # 学习卡、词表、进度、偏好与听写控制
│   ├── study.css                # 学习页局部样式
│   ├── StudyDialog.vue          # 教材、课程和帮助弹窗
│   ├── StudyIcon.vue            # 学习页与弹窗的 SVG 图标
│   ├── WordArt.vue              # 按词条与答案状态显示插图或波形
│   ├── assets/word-art/         # 39 幅本地 SVG 教学插图
│   ├── SettingsPage.vue         # 背景选择、偏好控件、缓存统计和清除确认
│   ├── BackgroundStickers.vue   # 预览与缩略图共用的四款贴纸
│   ├── backgrounds.js           # 可选背景、校验、恢复与切换
│   ├── backgrounds.css          # 背景图、预览裁切和视口适配
│   ├── assets/backgrounds/      # 四款 SVG 背景原稿及各自的宽屏版
│   ├── preferences.js           # 统一读写 localStorage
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

`src/App.vue` 管理学习状态，使用 `study.css` 的局部样式。主卡和词表共用 `getPhonetic(item)`，美式读取教材的 `phoneticSymbol`，英式调用 `src/data/britishPhonetics.js` 的 `getBritishPhonetic(item)`，按教材原词形查找，必要时用词性或原音标区分读音。主卡把当前词、答案可见性和播放状态传给 `WordArt.vue`。

`StudyDialog.vue` 按 `panel` 状态显示教材、课程或使用说明。`SettingsPage.vue` 由 `showSettings` 独立控制。两者都用原生 `dialog.showModal()`，学习页保持挂载。弹窗打开时，`App.vue` 锁定页面滚动并暂停左右方向键切词。

`App.vue` 引入 `backgrounds.css` 并调用 `useBackground()`。设置页通过 `v-model:background` 修改背景，取值经校验后写入根元素的 `data-background`。口音、自动发音和自动显示答案共用学习页的状态与处理函数。

设置页调用 `getCacheInfo()` 统计发音条数和大小。二次确认后才由 `App.vue` 调用 `stopDictation()` 停止听写和播放，再调用 `speechPlayer.clearCache()` 清空 IndexedDB 的发音缓存。此操作保留学习进度、背景和偏好。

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
3. **本地偏好与进度**由 `preferences.js` 读写。存储受限时仍可在本次学习中使用。当前教材保存在 `current_textbook`，每套教材按 `${textbookId}_progress_lesson` 和 `${textbookId}_progress_word` 独立保存进度。所有教材共用 `study_background`（默认 `sky`）、`pronunciation_accent`（默认英式 `uk`，美式 `us`）、`auto_play_enabled` 和 `auto_show_answer_enabled`（两个开关均默认关闭）。
4. **LAN 访问**: `server.host: '0.0.0.0'`，允许手机等局域网设备通过 IP 直接访问开发服务器测试。
5. **教材附录**：独立附录以 `{ unit: '附录', name: 'Numbers', words: [...] }` 追加到教材数组末尾。仅统计正式课数时排除附录。选课、切词、听写和进度恢复均使用完整数组的下标，维护时保留原单元顺序。
