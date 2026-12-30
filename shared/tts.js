// Vite 代理和 Cloudflare Pages 共用同一套请求地址、参数及请求头。
function service(target, buildPath, sendOrigin = false) {
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36',
  }
  if (sendOrigin) {
    headers.Referer = target + '/'
    headers.Origin = target
  }

  function rewrite(path) {
    const url = new URL(path, target)
    const params = url.searchParams
    const text = params.get('text') || params.get('audio')
    if (!text) return null
    return buildPath({ text, params, search: url.search })
  }
  return { target, headers, rewrite }
}

export const ttsServices = {
  youdao: service('https://dict.youdao.com', ({ text, params }) => {
    const audio = params.get('audio') || text
    const type = params.get('type') === '1' ? '1' : '2'
    return '/dictvoice?' + new URLSearchParams({ audio, type })
  }, true),
  google_dy: service('https://translate.google.com', ({ text, params }) => {
    const tl = params.get('accent') === 'uk' ? 'en-GB' : 'en-US'
    return '/translate_tts?' + new URLSearchParams({ ie: 'UTF-8', client: 'tw-ob', tl, q: text })
  }),
  tts: service('https://fanyi.baidu.com', ({ search }) => '/gettts' + search, true),
  google: service('https://ssl.gstatic.com', ({ text, params }) => {
    const region = params.get('accent') === 'uk' ? 'gb' : 'us'
    const word = encodeURIComponent(text.toLowerCase().trim())
    return `/dictionary/static/sounds/oxford/${word}--_${region}_1.mp3`
  }),
}

export function createTtsHandler(name) {
  const { target, headers, rewrite } = ttsServices[name]
  return async ({ request }) => {
    const path = rewrite(request.url)
    if (!path) return new Response('Missing text', { status: 400 })

    try {
      const response = await fetch(target + path, { headers })
      if (!response.ok) {
        return new Response('TTS request failed', { status: response.status })
      }
      const output = new Headers(response.headers)
      output.set('Access-Control-Allow-Origin', '*')
      output.set('Cache-Control', 'public, max-age=86400')
      if (!output.has('Content-Type')) output.set('Content-Type', 'audio/mpeg')
      return new Response(response.body, { status: response.status, headers: output })
    } catch {
      return new Response('TTS proxy error', { status: 502 })
    }
  }
}
