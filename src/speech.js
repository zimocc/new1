import { openSpeechCache } from './speechCache.js'

export function normalizeAccent(accent) {
  return accent === 'us' ? 'us' : 'uk'
}

function speechSources(text, accent) {
  const encoded = encodeURIComponent(text)
  const sources = [
    `/api/youdao?audio=${encoded}&type=${accent === 'uk' ? 1 : 2}`,
    `/api/google_dy?text=${encoded}&accent=${accent}`,
  ]
  // 百度的 lan=en 不能指定英音。牛津静态词典仅用于单词。
  if (accent === 'us') sources.push(`/api/tts?lan=en&text=${encoded}&spd=3`)
  if (/^[a-z]+(?:-[a-z]+)*$/i.test(text)) {
    sources.push(`/api/google?text=${encoded}&accent=${accent}`)
  }
  return sources
}

// 在首次用户手势内播放 1ms 静音 WAV，避免异步读取后丢失移动端的播放授权。
const silence = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA=='
const maxCacheBytes = 512 * 1024

function isAudio(blob) {
  return blob instanceof Blob && blob.size > 0 &&
    (!blob.type || /^(audio\/|application\/(octet-stream|ogg))/i.test(blob.type))
}

async function download(url, controller) {
  const timer = setTimeout(() => controller.abort(), 10000)
  try {
    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok || response.status === 206) return null
    return await response.blob()
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

export function createSpeechPlayer(onPlayingChange) {
  // 所有播放和降级都复用同一个已获得用户交互授权的 Audio。
  const audio = new Audio()
  const cacheReady = openSpeechCache()
  let unlocked = false
  let current = null

  function release(job) {
    audio.onerror = audio.onended = null
    job.attempt = null
    if (job.url) URL.revokeObjectURL(job.url)
    job.url = null
  }

  function stop() {
    if (!current) return
    const job = current
    current = null
    job.controller?.abort()
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
    release(job)
    onPlayingChange(false)
    job.resolve()
  }

  async function requireCache() {
    const cache = await cacheReady
    if (!cache) throw new Error('发音缓存不可用')
    return cache
  }

  function play(text, accent, forceOverride = false) {
    if (!text?.trim() || (current && !forceOverride)) return Promise.resolve()
    text = text.trim()
    accent = normalizeAccent(accent)
    const key = [accent, text]
    const sources = speechSources(text, accent)
    stop()

    return new Promise((resolve) => {
      const job = { text, resolve }
      current = job
      onPlayingChange(true)
      let cache

      function finish(error) {
        if (error?.name === 'NotAllowedError') unlocked = false
        console.warn('发音被浏览器拦截或所有音源均不可用', error)
        stop()
      }

      function start(src, blob, cached = false) {
        if (blob) {
          try {
            job.url = URL.createObjectURL(blob)
          } catch {
            cache = null
            if (cached) return tryNext()
          }
        }
        // 每个音源独立标记，避免同一次失败的 error 和 play() 拒绝触发两次降级。
        const attempt = {}
        job.attempt = attempt
        function failed(error) {
          if (current !== job || job.attempt !== attempt) return
          if (error?.name === 'NotAllowedError') return finish(error)
          if (cached) cache.update(key, null)
          release(job)
          tryNext()
        }

        // 换源会重置 error 和 ended，忽略上一段音频排队中的媒体事件。
        audio.onerror = () => {
          if (audio.error) failed(audio.error)
        }
        audio.onended = () => {
          if (current !== job || job.attempt !== attempt || !audio.ended) return
          unlocked = true
          if (cache && !cached && blob.size <= maxCacheBytes) cache.update(key, blob)
          stop()
        }
        audio.src = job.url || src
        try {
          audio.play()?.catch(failed)
        } catch (error) {
          failed(error)
        }
      }

      async function tryNext() {
        const src = sources.shift()
        if (!src) return finish()
        if (!cache) return start(src)
        job.controller = new AbortController()
        const blob = await download(src, job.controller)
        if (current !== job) return
        if (!isAudio(blob)) return tryNext()
        start(src, blob)
      }

      // 与读库并行。旧 WebView 的 play() 即使没有返回或一直挂起，也不阻塞发音。
      async function unlock() {
        audio.src = silence
        try {
          await audio.play()
          if (current === job && audio.src === silence) {
            unlocked = true
            audio.pause()
          }
        } catch (error) {
          if (current === job && audio.src === silence && error?.name === 'NotAllowedError') finish(error)
        }
      }

      async function prepare() {
        if (!cacheReady) return tryNext()
        if (!unlocked) unlock()
        try {
          cache = await cacheReady
          if (current !== job) return
          const blob = await cache?.get(key)
          if (current !== job) return
          if (isAudio(blob)) return start(null, blob, true)
          if (blob !== undefined) cache.update(key, null)
        } catch {
          cache = null
        }
        if (current === job) tryNext()
      }

      prepare()
    })
  }

  return {
    play,
    stop,
    async getCacheInfo() {
      return (await requireCache()).info()
    },
    async clearCache() {
      // 先取消当前任务，阻止迟到的下载或播放回调在清理后写回。
      stop()
      return (await requireCache()).clear()
    },
    get currentText() {
      return current?.text ?? ''
    },
  }
}
