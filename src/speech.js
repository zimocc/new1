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
  if (/^[a-z]+(?:-[a-z]+)*$/i.test(text.trim())) {
    sources.push(`/api/google?text=${encoded}&accent=${accent}`)
  }
  return sources
}

export function createSpeechPlayer(onPlayingChange) {
  // 所有播放和降级都复用同一个已获得用户交互授权的 Audio。
  const audio = new Audio()
  let current = null

  function stop() {
    if (!current) return
    const { resolve } = current
    current = null
    audio.onerror = audio.onended = null
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
    onPlayingChange(false)
    resolve()
  }

  function play(text, accent, forceOverride = false) {
    if (!text?.trim() || (current && !forceOverride)) return Promise.resolve()
    const sources = speechSources(text, normalizeAccent(accent))
    stop()

    return new Promise((resolve) => {
      function tryNext() {
        // 每个音源独立标记，避免同一次失败的 error 和 play() 拒绝触发两次降级。
        const attempt = { text, resolve }
        current = attempt
        function failed(error) {
          if (current !== attempt) return
          if (error?.name === 'NotAllowedError' || !sources.length) {
            console.warn('发音被浏览器拦截或所有音源均不可用', error)
            stop()
            return
          }
          tryNext()
        }

        // 换源会重置 error 和 ended，忽略上一段音频排队中的媒体事件。
        audio.onerror = () => {
          if (audio.error) failed(audio.error)
        }
        audio.onended = () => {
          if (current === attempt && audio.ended) stop()
        }
        audio.src = sources.shift()
        try {
          audio.play()?.catch(failed)
        } catch (error) {
          failed(error)
        }
      }
      onPlayingChange(true)
      tryNext()
    })
  }

  return {
    play,
    stop,
    get currentText() {
      return current?.text ?? ''
    },
  }
}
