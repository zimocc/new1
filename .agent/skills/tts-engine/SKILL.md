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

### 2.3 本地发音缓存

- 主卡、词表、自动播放和听写共用 `src/speech.js`。首次播放时，在用户手势内用同一个 Audio 播放 1 毫秒静音 WAV，和异步查库并行。静音不参与听写计次。
- `src/speechCache.js` 使用 IndexedDB 数据库 `speech-cache`（版本 1）的 `audio` 对象仓。键为 `[normalizeAccent(accent), text.trim()]`，保留大小写、标点和词间空格。同一浏览器和站点下，不同教材可以复用同一份音频。
- 请求朗读时按键查库。命中时直接播放本地 Blob。未命中时按上述顺序逐个请求音源，每次用同一份响应播放和缓存。只在正常播放结束后写入，单份上限为 512 KiB。降级音源成功后也使用同一个键。
- 设置页通过播放器的 `getCacheInfo()` 获取 `{ count, bytes }`。游标逐条统计所有教材、两种口音的缓存条目数和 Blob 字节数，无需请求音源或读取音频内容。
- 确认清除后，`clearCache()` 停止当前播放和下载，只清空 `audio` 对象仓，保留设置和学习进度。统计和清除都在事务提交后才返回成功。数据库不可用、事务中断、失败或超过 10 秒均会通知设置页操作失败。
- 本地音频无法解码时移除该条记录，从有道重新尝试。换词、切换口音和停止时取消旧下载、释放临时 URL，并忽略迟到的回调。单次下载超时为 10 秒。
- 打开或读取数据库受阻、超过 1 秒或存储 API 不可用时，播放器可直接使用在线地址。写入失败不影响播放。用户清除站点数据或浏览器回收存储后需要再次联网获取。缓存仅覆盖发音音频，页面本身仍需加载。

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

在项目根目录运行 `npm test`。`tests/speech.test.js` 检查双口音、降级、暂停、强制替换与两种环境的请求地址。`tests/speechCache.test.js` 检查重新打开后的离线重听、缓存键隔离、损坏恢复、异步取消、统计与清空、重新下载和存储异常。测试使用模拟音频、数据库和请求，不依赖外部服务。
