import assert from 'node:assert/strict'
import test from 'node:test'
import { setImmediate as flush } from 'node:timers/promises'
import { createSpeechPlayer } from '../src/speech.js'

const sound = text => new Blob([text], { type: 'audio/mpeg' })
const response = (body, status = 200) => new Response(body, { status, headers: { 'Content-Type': 'audio/mpeg' } })
const key = (text, accent = 'uk') => JSON.stringify([accent, text])

// 每次新建播放器都重新打开数据库，只有 IndexedDB 的数据跨页面保留。
function setup(t) {
  const entries = new Map()
  const urls = new Map()
  let nextId = 0
  function success(result) {
    const request = { result }
    queueMicrotask(() => request.onsuccess())
    return request
  }
  const store = {
    get: k => success(entries.get(JSON.stringify(k))),
    put(blob, k) { entries.set(JSON.stringify(k), blob); return {} },
    delete(k) { entries.delete(JSON.stringify(k)); return {} },
  }
  const db = {
    commit(tx, apply) {
      apply?.()
      tx.oncomplete()
    },
    transaction(name, mode) {
      assert.equal(name, 'audio')
      const tx = {
        abort() { tx.onabort() },
        objectStore(storeName) {
          assert.equal(storeName, 'audio')
          return {
            ...store,
            openCursor() {
              assert.equal(mode, 'readonly')
              const values = entries.values()
              const request = {}
              function next() {
                const { done, value } = values.next()
                request.result = done ? null : { value, continue: () => queueMicrotask(next) }
                request.onsuccess()
                if (done) db.commit(tx)
              }
              queueMicrotask(next)
              return request
            },
            clear() {
              assert.equal(mode, 'readwrite')
              const request = {}
              queueMicrotask(() => {
                request.onsuccess?.()
                db.commit(tx, () => entries.clear())
              })
              return request
            },
          }
        },
      }
      return tx
    },
  }
  globalThis.indexedDB = {
    open: () => success(db),
  }
  t.mock.method(URL, 'createObjectURL', blob => {
    const url = 'blob:' + nextId++
    urls.set(url, blob)
    return url
  })
  t.mock.method(URL, 'revokeObjectURL', url => urls.delete(url))
  const network = t.mock.method(globalThis, 'fetch', async src => response(src))
  t.mock.method(console, 'warn', () => {})

  let audio
  globalThis.Audio = class {
    constructor() { audio = this }
    sources = []
    play() {
      this.sources.push(this.src)
      this.error = null
      this.ended = false
      if (this.src.startsWith('data:')) return Promise.resolve()
      return new Promise((_, reject) => { this.reject = reject })
    }
    pause() {}
    load() {}
    removeAttribute(name) { this[name] = '' }
    end() {
      this.ended = true
      this.onended()
    }
    fail() {
      this.error = new Error('解码失败')
      this.onerror()
    }
  }
  t.after(() => {
    delete globalThis.indexedDB
    delete globalThis.Audio
  })
  function open() {
    const states = []
    const player = createSpeechPlayer(value => states.push(value))
    return { player, audio, states }
  }
  return { open, entries, store, network, urls, db }
}

test('离线统计两种口音的条数和字节，清空后可重新下载并缓存', async t => {
  const { open, entries, network } = setup(t)
  const { player, audio } = open()
  entries.set(key('water'), sound('英'))
  entries.set(key('water', 'us'), sound('us'))
  assert.deepEqual(await player.getCacheInfo(), { count: 2, bytes: 5 })
  await player.clearCache()
  assert.equal(entries.size, 0)
  await player.clearCache()
  assert.deepEqual(await player.getCacheInfo(), { count: 0, bytes: 0 })
  assert.equal(network.mock.callCount(), 0)
  const done = player.play('water')
  await flush()
  audio.end()
  await done
  assert.equal(network.mock.callCount(), 1)
  assert.deepEqual(await player.getCacheInfo(), { count: 1, bytes: entries.get(key('water')).size })
})

test('清空会取消当前下载，迟到的响应不会播放或回写', async t => {
  const { open, network, entries, urls } = setup(t)
  const { player, audio } = open()
  let respond
  network.mock.mockImplementationOnce(() => new Promise(resolve => { respond = resolve }))
  const done = player.play('water')
  await flush()
  await player.clearCache()
  assert.equal(network.mock.calls[0].arguments[1].signal.aborted, true)
  respond(response('late'))
  await done
  await flush()
  assert.equal(audio.src, '')
  assert.equal(urls.size, 0)
  assert.equal(entries.size, 0)
})

test('清空等待事务提交，事务中断、失败或超时均报错', async t => {
  const { open, db, entries } = setup(t)
  const { player } = open()
  entries.set(key('cat'), sound('cat'))
  let pending
  t.mock.method(db, 'commit', tx => { pending = tx })
  let settled = false
  const clear = player.clearCache().finally(() => { settled = true })
  await flush()
  assert.equal(settled, false)
  pending.abort()
  await assert.rejects(clear)
  assert.equal(entries.size, 1)
  const info = player.getCacheInfo()
  await flush()
  pending.onerror()
  await assert.rejects(info)
  let timeout
  t.mock.method(globalThis, 'setTimeout', callback => { timeout = callback }, { times: 1 })
  const stuck = player.clearCache()
  await flush()
  timeout()
  await assert.rejects(stuck)
  assert.equal(entries.size, 1)
})

test('数据库打开受阻或接口不可用时，统计和清空均报错', async t => {
  const { open, network } = setup(t)
  const blocked = {}
  t.mock.method(indexedDB, 'open', () => blocked)
  const { player } = open()
  blocked.onblocked()
  delete globalThis.indexedDB
  for (const item of [player, open().player]) {
    await assert.rejects(item.getCacheInfo())
    await assert.rejects(item.clearCache())
  }
  assert.equal(network.mock.callCount(), 0)
})

test('按需获取并完整播放后才缓存，立即重听和重新打开页面都无需联网', async t => {
  const { open, entries, network, urls } = setup(t)
  const { player, audio, states } = open()
  assert.equal(network.mock.callCount(), 0)
  const done = player.play('  Ice cream!  ')
  assert.match(audio.src, /^data:audio\/wav/, '在首次手势内解锁同一个播放器')
  await flush()
  const original = urls.get(audio.src)
  assert.equal(await original.text(), '/api/youdao?audio=Ice%20cream!&type=1')
  assert.equal(entries.size, 0)
  audio.end()
  await done
  assert.equal(entries.get(key('Ice cream!')), original)
  assert.equal(urls.size, 0)

  network.mock.mockImplementation(async () => { throw new Error('离线') })
  const again = player.play('Ice cream!', 'uk')
  await flush()
  assert.equal(audio.sources.length, 3, '只在首次解锁')
  assert.equal(urls.get(audio.src), original)
  audio.end()
  await again
  assert.deepEqual(states, [true, false, true, false])

  const next = open()
  const replay = next.player.play('Ice cream!', 'invalid')
  await flush()
  assert.equal(urls.get(next.audio.src), original)
  next.audio.end()
  await replay
  assert.equal(urls.size, 0)
  assert.equal(network.mock.callCount(), 1)
})

test('口音、原文大小写、标点和词间空格均区分缓存', async t => {
  const { open, entries, network } = setup(t)
  const { player, audio } = open()
  for (const [text, accent] of [
    ['ice cream', 'us'], ['ice cream', 'uk'], ['Ice cream'], ['ice cream!'], ['ice  cream'],
  ]) {
    const done = player.play(text, accent)
    await flush()
    audio.end()
    await done
    assert.equal(await entries.get(key(text, accent)).text(),
      '/api/youdao?audio=' + encodeURIComponent(text) + '&type=' + (accent === 'us' ? 2 : 1))
  }
  assert.equal(network.mock.callCount(), 5)
})

test('损坏的本地音频会移除，从首选音源重试并保存最终成功的发音', async t => {
  const { open, entries, network, urls } = setup(t)
  entries.set(key('water', 'us'), sound('损坏'))
  const { player, audio } = open()
  const done = player.play('water', 'us')
  await flush()
  assert.equal(network.mock.callCount(), 0)
  audio.fail()
  audio.reject(new Error())
  await flush()
  assert.equal(entries.size, 0)
  assert.equal(network.mock.callCount(), 1)
  assert.equal(await urls.get(audio.src).text(), '/api/youdao?audio=water&type=2')
  audio.fail()
  await flush()
  const fallback = urls.get(audio.src)
  assert.equal(await fallback.text(), '/api/google_dy?text=water&accent=us')
  audio.end()
  await done
  assert.equal(entries.get(key('water', 'us')), fallback)
  const again = player.play('water', 'us')
  await flush()
  assert.equal(urls.get(audio.src), fallback)
  assert.equal(network.mock.callCount(), 2)
  player.stop()
  await again
  assert.equal(urls.size, 0)
})

test('请求失败、空响应、HTML、部分响应和超限音频不入库', async t => {
  const { open, network, entries, urls } = setup(t)
  const { player, audio, states } = open()
  const responses = [
    new Response('<html/>', { headers: { 'Content-Type': 'text/html' } }),
    response(''),
    response('error', 502),
    response('partial', 206),
  ]
  network.mock.mockImplementation(async () => responses.shift())
  await player.play('water', 'us')
  assert.equal(network.mock.callCount(), 4)
  assert.deepEqual(states, [true, false])
  assert.equal(urls.size, 0)
  network.mock.mockImplementation(async () => response(new Uint8Array(600 * 1024)))
  const large = player.play('water', 'uk')
  await flush()
  audio.end()
  await large
  assert.equal(entries.size, 0)
})

test('播放缓存时遇到 NotAllowedError 直接停止，既不删缓存也不请求网络', async t => {
  const { open, network, entries, urls } = setup(t)
  entries.set(key('apple'), sound('ok'))
  const { player, audio, states } = open()
  const done = player.play('apple')
  await flush()
  audio.reject(new DOMException('Blocked', 'NotAllowedError'))
  await done
  assert.equal(entries.size, 1)
  assert.equal(urls.size, 0)
  assert.equal(network.mock.callCount(), 0)
  assert.deepEqual(states, [true, false])
})

test('首次授权被拒时不请求音源，下一次手动播放可以重新授权', async t => {
  const { open, network } = setup(t)
  const { player, audio, states } = open()
  t.mock.method(audio, 'play', async () => {
    throw new DOMException('Blocked', 'NotAllowedError')
  }, { times: 1 })
  await player.play('apple')
  assert.equal(network.mock.callCount(), 0)
  assert.deepEqual(states, [true, false])
  const retry = player.play('apple')
  assert.match(audio.src, /^data:audio\/wav/)
  await flush()
  assert.equal(network.mock.callCount(), 1)
  audio.end()
  await retry
})

test('强制换词、切口音、停止均能取消未完成的读库、下载和播放', async t => {
  const { open, store, network, entries, urls } = setup(t)
  const { player, audio, states } = open()
  const late = { result: sound('late') }
  t.mock.method(store, 'get', () => late, { times: 1 })
  const first = player.play('first')
  await flush()
  let respond
  network.mock.mockImplementationOnce(() => new Promise(resolve => { respond = resolve }))
  const second = player.play('apple', 'uk', true)
  await first
  await flush()
  late.onsuccess()
  const third = player.play('apple', 'us', true)
  await second
  assert.equal(network.mock.calls[0].arguments[1].signal.aborted, true)
  respond(response('过期'))
  await flush()
  assert.equal(await urls.get(audio.src).text(), '/api/youdao?audio=apple&type=2')
  assert.equal(audio.sources.length, 2)
  player.stop()
  audio.reject(new Error())
  await third
  assert.equal(entries.size, 0)
  assert.equal(urls.size, 0)
  assert.equal(network.mock.callCount(), 2)
  assert.deepEqual(states, [true, false, true, false, true, false])
})

test('存储配额不足不影响播放，读库受阻时仍可直接播放原地址', async t => {
  const { open, store, entries, network } = setup(t)
  const { player, audio } = open()
  t.mock.method(store, 'put', () => { throw new DOMException('Full', 'QuotaExceededError') })
  const done = player.play('book')
  await flush()
  audio.end()
  await done
  assert.equal(entries.size, 0)
  const blocked = {}
  t.mock.method(indexedDB, 'open', () => blocked)
  const next = open()
  const direct = next.player.play('book')
  blocked.onblocked()
  await flush()
  assert.equal(next.audio.src, '/api/youdao?audio=book&type=1')
  next.audio.end()
  await direct
  assert.equal(network.mock.callCount(), 1)
})

test('读库长期无响应时改用直连，迟到的结果不能覆盖当前音源', async t => {
  const { open, store, network } = setup(t)
  const { player, audio } = open()
  await flush()
  const late = { result: sound('late') }
  t.mock.method(store, 'get', () => late)
  let timeout
  t.mock.method(globalThis, 'setTimeout', callback => { timeout = callback }, { times: 1 })
  const done = player.play('apple')
  await flush()
  timeout()
  await flush()
  late.onsuccess()
  await flush()
  assert.equal(audio.src, '/api/youdao?audio=apple&type=1')
  assert.equal(network.mock.callCount(), 0)
  audio.end()
  await done
})
