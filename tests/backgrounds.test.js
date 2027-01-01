import assert from 'node:assert/strict'
import test from 'node:test'
import { backgrounds, useBackground } from '../src/backgrounds.js'

function setup(t) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor)
    else delete globalThis.localStorage
  })
  const data = new Map([['pronunciation_accent', 'us']])
  const storage = {
    getItem: key => data.get(key),
    setItem: (key, value) => data.set(key, value),
  }
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage })
  return { dataset: {} }
}

test('缺失或非法的背景选择默认使用晴空纸飞机', t => {
  const root = setup(t)
  for (const saved of [undefined, null, '', 'unknown', 'constructor', '__proto__']) {
    localStorage.setItem('study_background', saved)
    assert.equal(useBackground(root).value, 'sky')
    assert.equal(root.dataset.background, 'sky')
  }
})

test('四款学习背景立即应用并在下次启动时恢复，不改动其他偏好', t => {
  const root = setup(t)
  const selected = useBackground(root)
  assert.deepEqual(Object.values(backgrounds), ['蓝格练习本', '晴空纸飞机', '奶油彩纸', '薄荷花园'])
  for (const id of Object.keys(backgrounds)) {
    selected.value = id
    assert.equal(selected.value, id)
    assert.equal(root.dataset.background, id)
    assert.equal(localStorage.getItem('study_background'), id)
    assert.equal(useBackground(root).value, id)
  }
  selected.value = 'invalid'
  assert.equal(root.dataset.background, 'sky')
  assert.equal(localStorage.getItem('pronunciation_accent'), 'us')
})

test('本地存储不可访问时，仍能在本次使用期间切换背景', t => {
  const root = setup(t)
  Object.defineProperty(globalThis, 'localStorage', { get() { throw new Error('denied') } })
  const selected = useBackground(root)
  assert.equal(selected.value, 'sky')
  selected.value = 'garden'
  assert.equal(selected.value, 'garden')
  assert.equal(root.dataset.background, 'garden')
})
