import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import test from 'node:test'
import { createSpeechPlayer, normalizeAccent } from '../src/speech.js'
import config from '../vite.config.js'
import { onRequest as googleDynamic } from '../functions/api/google_dy.js'

function setup(t) {
  const requests = []
  const states = []
  let audio
  globalThis.Audio = class {
    constructor() {
      assert.equal(audio, undefined, '所有音源应共用一个 Audio')
      audio = this
    }
    play() {
      this.ended = this.paused = false
      this.error = null
      return new Promise((_, reject) => requests.push({ src: this.src, reject }))
    }
    pause() { this.paused = true }
    removeAttribute(name) { this[name] = '' }
    load() { this.currentTime = 0 }
    fail() {
      this.error = new Error('解码失败')
      this.onerror()
    }
    end() {
      this.ended = true
      this.onended()
    }
  }
  t.after(() => { delete globalThis.Audio })
  t.mock.method(console, 'warn', () => {})
  const player = createSpeechPlayer(value => states.push(value))
  return { player, audio, requests, states }
}

test('缺失、空或无效的口音偏好默认英式，保留已保存的英美选择', () => {
  for (const saved of [undefined, null, '', 'invalid', 'uk']) {
    assert.equal(normalizeAccent(saved), 'uk')
  }
  assert.equal(normalizeAccent('us'), 'us')
})

test('已选美音逐级降级，媒体错误和 play 拒绝只换源一次', async t => {
  const { player, audio, requests, states } = setup(t)
  const done = player.play('water', 'us')
  audio.fail()
  requests[0].reject(new Error())
  await Promise.resolve()
  assert.equal(requests.length, 2)
  requests[1].reject(new Error())
  await Promise.resolve()
  audio.onerror() // 旧音源延迟到达的事件
  audio.fail()
  audio.end()
  await done
  assert.deepEqual(requests.map(r => r.src), [
    '/api/youdao?audio=water&type=2',
    '/api/google_dy?text=water&accent=us',
    '/api/tts?lan=en&text=water&spd=3',
    '/api/google?text=water&accent=us',
  ])
  assert.deepEqual(states, [true, false])
})

test('默认英音不回退百度，短语和缩写不请求牛津单词音频', async t => {
  const { player, audio, requests } = setup(t)
  const done = player.play('water')
  audio.fail()
  audio.fail()
  audio.fail()
  await done
  assert.deepEqual(requests.map(r => r.src), [
    '/api/youdao?audio=water&type=1',
    '/api/google_dy?text=water&accent=uk',
    '/api/google?text=water&accent=uk',
  ])
  for (const phrase of ['ice cream', "can't"]) {
    const phraseDone = player.play(phrase, 'uk')
    audio.fail()
    audio.fail()
    await phraseDone
  }
  assert.equal(requests.length, 7)
})

test('手动重复点击、强制切换、暂停均正确结束等待，旧请求不能影响新音频', async t => {
  const { player, audio, requests, states } = setup(t)
  const first = player.play('water', 'us')
  await player.play('apple')
  assert.equal(player.currentText, 'water')
  const second = player.play('water', 'uk', true)
  await first
  requests[0].reject(new Error())
  audio.onended()
  await Promise.resolve()
  assert.equal(audio.src, '/api/youdao?audio=water&type=1')
  assert.equal(player.currentText, 'water')
  audio.currentTime = 0.5
  player.stop()
  requests[1].reject(new Error())
  await second
  assert.equal(audio.paused, true)
  assert.equal(audio.currentTime, 0)
  assert.equal(audio.src, '')
  assert.equal(player.currentText, '')
  assert.equal(states.at(-1), false)
  assert.equal(requests.length, 2)
})

test('浏览器拦截播放后立即结束，不再请求其他音源', async t => {
  const { player, requests, states } = setup(t)
  const done = player.play('water', 'uk')
  requests[0].reject(new DOMException('Blocked', 'NotAllowedError'))
  await done
  assert.equal(requests.length, 1)
  assert.deepEqual(states, [true, false])
})

test('Google 动态代理不会向上游转发本地页面的 Referer', async t => {
  const path = '/api/google_dy?text=doctor&accent=uk'
  const headers = { Referer: 'http://127.0.0.1:5173/', Range: 'bytes=0-' }
  const proxy = Object.values(config.server.proxy).find(p => p.target === 'https://translate.google.com')
  const server = new EventEmitter()
  const forwarded = new Headers({ ...headers, ...proxy.headers })
  proxy.configure(server)
  server.emit('proxyReq', { removeHeader: name => forwarded.delete(name) })
  assert.equal(forwarded.has('referer'), false)
  assert.equal(forwarded.get('range'), 'bytes=0-')

  const upstream = t.mock.method(globalThis, 'fetch', async () => new Response())
  await googleDynamic({ request: new Request('https://example.org' + path, { headers }) })
  const options = upstream.mock.calls[0].arguments[1]
  assert.equal(new Headers(options.headers).has('referer'), false)
})

test('Vite 和 Pages 路由唯一且转发一致，兼容旧参数及默认美音', async t => {
  const upstream = t.mock.method(globalThis, 'fetch', async () => new Response(new Uint8Array([1])))
  for (const [route, expected] of [
    ['youdao?text=water', 'https://dict.youdao.com/dictvoice?audio=water&type=2'],
    ['youdao?audio=water&type=1', 'https://dict.youdao.com/dictvoice?audio=water&type=1'],
    ['google_dy?audio=water', 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en-US&q=water'],
    ['google_dy?text=ice%20%26%20snow&accent=uk', 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en-GB&q=ice+%26+snow'],
    ['google?text=Water', 'https://ssl.gstatic.com/dictionary/static/sounds/oxford/water--_us_1.mp3'],
    ['google?text=Water&accent=uk', 'https://ssl.gstatic.com/dictionary/static/sounds/oxford/water--_gb_1.mp3'],
    ['tts?lan=en&text=water&spd=3', 'https://fanyi.baidu.com/gettts?lan=en&text=water&spd=3'],
  ]) {
    const path = '/api/' + route
    const matches = Object.entries(config.server.proxy).filter(([key]) => new RegExp(key).test(path))
    assert.equal(matches.length, 1, route)
    const proxy = matches[0][1]
    assert.equal(proxy.target + proxy.rewrite(path), expected)
    const { onRequest } = await import(`../functions/api/${route.split('?')[0]}.js`)
    const response = await onRequest({ request: new Request('https://example.org' + path) })
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('cache-control'), 'public, max-age=86400')
    assert.equal(upstream.mock.calls.at(-1).arguments[0], expected)
  }
})
