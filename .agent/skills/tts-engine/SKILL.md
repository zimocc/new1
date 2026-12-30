# 🔊 语音引擎架构 (TTS ENGINE)

## 一、双环境代理设计

为了解决 TTS API 的跨域限制（CORS）和防盗链（Referer 校验），项目采用了双环境代理方案。

### 1.1 开发环境 (Vite Proxy)
在 `vite.config.js` 中配置 `server.proxy`，按完整路径匹配，防止 `/api/google` 截获 `/api/google_dy`。开发和生产共用 `shared/tts.js` 中的请求参数与请求头。
- **/api/tts**: 转发至百度翻译 (`fanyi.baidu.com`)。
- **/api/youdao**: 转发至有道词典 (`dict.youdao.com`)。
- **/api/google**: 转发至 Google 静态资源 (`ssl.gstatic.com`)。
- **/api/google_dy**: 转发至 Google 翻译 (`translate.google.com`)。

### 1.2 生产环境 (Cloudflare Functions)
在 `functions/api/` 目录下实现 Serverless 接口：
- **tts.js**, **youdao.js**, **google.js**, **google_dy.js**。
- **核心逻辑**: 手动伪造请求头（UA, Origin, Referer），并透传音频流 Body。
- **优化**: 设置 `Cache-Control: public, max-age=86400`，使 Cloudflare 边缘节点缓存音频，节省流量。

---

## 二、自动降级链路 (Fallback Mechanism) ★

应用内置了高度稳健的发音逻辑，当某个引擎不可用时会自动尝试下一个。

### 2.1 链路顺序
1. **Youdao** 按口音请求词典发音。
2. **Google Dynamic** 按口音动态合成。
3. **Baidu** 使用 `lan=en&spd=3`。该接口无法可靠指定英音，英式模式跳过此步骤。
4. **Google Static** 按口音匹配牛津词典静态库，仅限单词，跳过短语及含撇号的词。

### 2.2 实现细节
- **全局实例**: `src/speech.js` 中的播放器复用同一个 `new Audio()` 实例，避免手机浏览器拦截播放。
- **播放与停止**: 页面读取偏好和 `play(text, accent, forceOverride = false)` 共用 `normalizeAccent`，仅 `us` 使用美式，缺省或无效时使用英式 `uk`。强制替换和 `stop()` 会停止旧音频并结束旧播放的 Promise。
- **错误捕获**: 同时处理 `error` 和 `play()` 的拒绝，每个音源只降级一次，并忽略旧音源的迟到事件。
- **静音预防**: 如果捕获到 `NotAllowedError`（用户未交互），则主动终止链路并重置状态，避免静音循环消耗 API。

---

## 三、API 参数说明

前端请求有道和 Google 时始终传入口音。为兼容旧客户端，代理在省略 `type` 或 `accent` 时仍返回美音。

### 3.1 百度代理 (`/api/tts`)
- `lan`: 语言 (`en` / `zh`)
- `text`: 要朗读的文本
- `spd`: 速度 (1-9)

### 3.2 有道代理 (`/api/youdao`)
- `audio`: 要朗读的文本
- `type`: 1 为英音，2 为美音

### 3.3 Google 动态代理 (`/api/google_dy`)
- `text`: 要朗读的文本
- `client=tw-ob`，默认使用 `tl=en-US`，`accent=uk` 使用 `tl=en-GB`。
- 开发与生产均省略页面 `Referer`，避免 Google 动态接口因收到本地页面地址而返回 404。

### 3.4 Google 静态代理 (`/api/google`)
- `text` 为单词。默认请求 `word--_us_1.mp3`，`accent=uk` 请求 `word--_gb_1.mp3`。
- 两个 Google 接口都兼容旧的 `audio` 参数。前端将口音写入请求地址，避免不同口音共用同一缓存。

## 四、离线回归测试

在项目根目录运行 `node --test tests/speech.test.js`，检查双口音、降级、暂停、强制替换与两种环境的请求地址。测试使用模拟音频和请求，不依赖外部服务。
