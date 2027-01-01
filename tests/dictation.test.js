import assert from 'node:assert/strict'
import test from 'node:test'
import vue from '@vitejs/plugin-vue'
import { createServer } from 'vite'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'

// 用项目已有的 Vue 和 Vite 运行主界面的切词操作，无需浏览器和真实音源。
async function setup(t) {
  const server = await createServer({
    configFile: false,
    plugins: [vue()],
    server: { middlewareMode: true, watch: null, hmr: false },
    optimizeDeps: { noDiscovery: true },
  })
  const { default: App } = await server.ssrLoadModule('/src/App.vue').finally(() => server.close())
  let app
  globalThis.document = { documentElement: { dataset: {} } }
  globalThis.Audio = class {}
  t.after(() => {
    delete globalThis.document
    delete globalThis.Audio
  })
  await renderToString(createSSRApp({
    setup() {
      app = App.setup({}, { expose() {} })
      return () => null
    },
  }))
  t.mock.timers.enable({ apis: ['setTimeout'] })
  return app
}

test('听写时连续切词只保留最后一词的三遍朗读和倒计时', async t => {
  const app = await setup(t)
  const spoken = []
  let finish
  t.mock.method(app.speechPlayer, 'play', (word, accent, override) => {
    assert.ok(override)
    finish?.()
    spoken.push(word)
    return new Promise(resolve => { finish = resolve })
  })
  const [first, second, third] = app.validWordList.value.map(item => item.word)
  app.toggleDictation()
  app.nextWord()
  app.prevWord()
  app.selectWord(2)
  await Promise.resolve()
  assert.deepEqual(spoken, [first, second, first, third])
  t.mock.timers.tick(5000)
  assert.equal(spoken.length, 4)

  for (let repeat = 1; repeat <= 3; repeat++) {
    finish()
    await Promise.resolve()
    t.mock.timers.tick(repeat === 3 ? 4999 : 1999)
    app.selectWord(2)
    assert.equal(spoken.length, 3 + repeat)
    if (repeat < 3) t.mock.timers.tick(1)
  }
  assert.deepEqual(spoken.slice(3), [third, third, third])

  app.prevWord()
  finish()
  await Promise.resolve()
  t.mock.timers.tick(1999)
  assert.equal(app.currentWordIdx.value, 1)
  t.mock.timers.tick(1)
  assert.deepEqual(spoken.slice(6), [second, second])
  app.toggleDictation()
  await Promise.resolve()
  t.mock.timers.tick(10000)
  assert.equal(spoken.length, 8)
})
