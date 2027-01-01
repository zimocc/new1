import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { parse } from 'vue/compiler-sfc'

const src = new URL('../src/', import.meta.url)
const read = file => readFileSync(new URL(file, src), 'utf8')

test('Vue 界面不用 emoji、图标字体或 SVG 文字绘制图标', () => {
  for (const file of readdirSync(src, { recursive: true }).filter(name => name.endsWith('.vue'))) {
    const source = read(file)
    assert.doesNotMatch(source, /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u, file)
    assert.doesNotMatch(source, /<text\b|\biconfont\b|\bfont-awesome\b/i, file)
    if (file.endsWith('Icon.vue')) {
      assert.match(source, /<svg\b/, file)
      assert.doesNotMatch(source, /font-family|@font-face/i, file)
    }
  }
})

function* elements(node) {
  for (const child of node.children ?? []) {
    if (child.tag) yield child
    yield* elements(child)
  }
}

test('使用说明与当前教材由同级按钮分别打开', () => {
  const { descriptor } = parse(read('App.vue'))
  const click = node => node.props?.find(p => p.name === 'on' && p.arg?.content === 'click')
  const opens = modal => node => node.tag === 'button' && click(node)?.exp?.content.includes(modal)
  const group = [...elements(descriptor.template.ast)].find(node => node.children.some(opens('showHelpModal')))
  assert.ok(group && group.tag !== 'button' && !click(group))
  const help = group.children.find(opens('showHelpModal'))
  const textbook = group.children.find(opens('showTextbookModal'))
  assert.ok(textbook && textbook !== help)
})

test('切词按钮只显示对应方向的箭头并保留中文无障碍名称', () => {
  const { descriptor } = parse(read('App.vue'))
  const buttons = [...elements(descriptor.template.ast)].filter(node => node.tag === 'button')
  for (const [label, direction] of [['上一个', 'prev'], ['下一个', 'next']]) {
    const button = buttons.find(node => node.props.some(p => p.name === 'aria-label' && p.value?.content === label))
    assert.ok(button, label)
    assert.deepEqual(button.children.map(child => child.tag), ['UiIcon'], label)
    assert.ok(button.children[0].props.some(p => p.name === 'name' && p.value?.content === direction), label)
  }
})
