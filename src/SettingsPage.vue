<template>
  <dialog ref="dialog" class="settings-page" aria-labelledby="settings-title" @close.self="emit('close')">
    <BackgroundStickers />
    <header>
      <button type="button" class="key back" aria-label="返回学习" autofocus @click="dialog.close()">
        <svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>
      </button>
      <h2 id="settings-title">设置</h2>
    </header>

    <section class="panel appearance">
      <h3>
        <svg viewBox="0 0 26 26" aria-hidden="true">
          <path d="M13 2a11 11 0 1 0 0 22c5 0 0-5 3-7 2-2 8 1 8-5Q23 3 13 2" fill="#ffc65e"/>
          <circle cx="6.5" cy="13" r="2.2" fill="#f37165"/><circle cx="10" cy="7.5" r="2.2" fill="#fff"/>
          <circle cx="16.5" cy="7" r="2.2" fill="#8865e5"/><circle cx="20" cy="12.5" r="2" fill="#4ab997"/>
          <circle cx="10" cy="18.5" r="2" fill="#fff"/>
        </svg>
        学习背景
      </h3>
      <div class="preview" aria-live="polite" aria-atomic="true">
        <div><small>当前使用</small><strong>{{ backgrounds[background] }}</strong></div>
        <svg aria-hidden="true" viewBox="0 0 100 100"><use :href="'#sticker-' + background"/></svg>
      </div>
      <div class="swatches" role="group" aria-label="选择学习背景">
        <button v-for="(name, id) in backgrounds" :key="id" type="button" class="swatch"
                :data-background="id" :aria-pressed="background === id" @click="background = id">
          <span class="picture">
            <svg aria-hidden="true" viewBox="0 0 100 100"><use :href="'#sticker-' + id"/></svg>
            <svg v-if="background === id" class="icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 12l5.5 5.5L20 6"/>
            </svg>
          </span>
          {{ name }}
        </button>
      </div>
    </section>

    <section class="panel preferences">
      <h3>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <g transform="rotate(-12 12 12)">
            <rect x="3" y="2" width="18" height="21" rx="4" fill="#7259d3"/>
            <path d="M19 20H7" stroke="white" stroke-width="2.6" stroke-linecap="round"/>
            <rect x="3" y="1" width="18" height="17" rx="3" fill="#9880ef"/>
            <path d="M9 1h6v10L12 9l-3 2Z" fill="#ffe393"/>
          </g>
        </svg>
        学习偏好
      </h3>
      <div class="row">
        <svg class="icon" color="#508edd" viewBox="0 0 26 26" aria-hidden="true">
          <circle cx="13" cy="13" r="10" fill="#e2f2ff" stroke-width="2"/>
          <path d="M3 13h20M13 3q-10 10 0 20 10-10 0-20" stroke-width="1.8"/>
        </svg>
        英语口音
        <div class="accents" role="group" aria-label="英语口音">
          <button v-for="(label, id) in accents" :key="id" type="button"
                  :aria-pressed="accent === id" @click="accent !== id && emit('toggle-accent')">
            {{ label }}
          </button>
        </div>
      </div>
      <button type="button" class="row" role="switch" :aria-checked="autoPlay"
              :disabled="isDictating" @click="emit('toggle-auto-play')">
        <svg class="icon" color="#24a78e" aria-hidden="true" viewBox="0 0 24 24">
          <path d="M3 9h3l5-5v16l-5-5H3Z" fill="currentColor"/>
          <path d="M15 8q4 4 0 8M18.5 5q6.5 7 0 14"/>
        </svg>
        自动发音 <small v-if="isDictating">听写中</small>
        <span class="switch" aria-hidden="true"></span>
      </button>
      <button type="button" class="row" role="switch" :aria-checked="autoAnswer" @click="emit('toggle-auto-answer')">
        <svg class="icon" color="#eb9048" aria-hidden="true" viewBox="0 0 24 24">
          <path d="M2 12q10-15 20 0-10 15-20 0Z"/><circle cx="12" cy="12" r="3"/>
        </svg>
        自动显示答案 <span class="switch" aria-hidden="true"></span>
      </button>
    </section>

    <button ref="clearButton" type="button" class="panel clear" aria-haspopup="dialog"
            :disabled="!canClear" @click="confirmClear">
      <svg class="icon" color="#7c86a5" aria-hidden="true" viewBox="0 0 24 24">
        <path d="M3 6h18M5 6l1 14q0 1 2 1h8q2 0 2-1l1-14M9 6V3h6v3m-5 5v5m4 0v-5" stroke-width="2"/>
      </svg>
      <span>清除缓存<small role="status">{{ status }}</small></span>
      <svg v-if="canClear" class="icon" color="#868ca4" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M9 5l7 7-7 7"/>
      </svg>
    </button>

    <button ref="done" type="button" class="key done" @click="dialog.close()">
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l5.5 5.5L20 6"/></svg>
      完成
    </button>

    <dialog ref="confirmation" class="confirmation" aria-labelledby="cache-title" aria-describedby="cache-detail"
            @cancel.stop.prevent="cancel" @click.self="cancel">
      <section class="panel">
        <h3 id="cache-title">清除全部发音缓存？</h3>
        <p id="cache-detail">清除后将停止播放和听写，下次播放需要联网。学习进度、背景和偏好都会保留。</p>
        <div class="actions">
          <button type="button" class="key" :disabled="stage === 'clearing'" @click="cancel">取消</button>
          <button type="button" class="key confirm" :disabled="stage === 'clearing'" @click="clear">
            {{ stage === 'clearing' ? '清除中…' : '确认清除' }}
          </button>
        </div>
      </section>
    </dialog>
  </dialog>
</template>

<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import BackgroundStickers from './BackgroundStickers.vue'
import { backgrounds } from './backgrounds.js'

const accents = { uk: '英式', us: '美式' }
const background = defineModel('background', { type: String, required: true })
const props = defineProps({
  accent: { type: String, required: true },
  autoPlay: Boolean,
  autoAnswer: Boolean,
  isDictating: Boolean,
  getCacheInfo: { type: Function, required: true },
  clearCache: { type: Function, required: true },
  isPlaying: Boolean,
})
const emit = defineEmits(['close', 'toggle-accent', 'toggle-auto-play', 'toggle-auto-answer'])
const dialog = ref(null)
const confirmation = ref(null)
const clearButton = ref(null)
const done = ref(null)
const stage = ref('loading')
const summary = ref('')
const canClear = computed(() => stage.value === 'ready' || stage.value === 'failed')
const status = computed(() => ({
  loading: '正在读取发音缓存…',
  ready: summary.value,
  empty: '暂无发音缓存',
  unavailable: '本机缓存暂不可用',
  confirm: '等待确认',
  clearing: '正在清除缓存…',
  cleared: '发音缓存已清除',
  failed: '清除失败，请重试',
})[stage.value])

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`
}

// 在设置页停留期间，听写仍可能写入新发音。只显示最新一次统计。
let readId = 0
async function refresh() {
  const id = ++readId
  try {
    const { count, bytes } = await props.getCacheInfo()
    if (id !== readId) return
    summary.value = `${count} 条发音 · ${formatSize(bytes)}`
    stage.value = count ? 'ready' : 'empty'
  } catch {
    if (id === readId) stage.value = 'unavailable'
  }
}

onMounted(() => {
  dialog.value.showModal()
  refresh()
})
watch(() => props.isPlaying, playing => {
  if (!playing && !['confirm', 'clearing'].includes(stage.value)) refresh()
})

function confirmClear() {
  if (!canClear.value) return
  readId++
  stage.value = 'confirm'
  confirmation.value.showModal()
}

async function cancel() {
  if (stage.value !== 'confirm') return
  stage.value = 'ready'
  confirmation.value.close()
  await nextTick()
  clearButton.value.focus()
  refresh()
}

async function clear() {
  if (stage.value !== 'confirm') return
  stage.value = 'clearing'
  try {
    await props.clearCache()
    stage.value = 'cleared'
  } catch {
    stage.value = 'failed'
  }
  await nextTick()
  confirmation.value.close()
  if (canClear.value) clearButton.value.focus()
  else done.value.focus()
}
</script>

<style scoped>
dialog {
  color-scheme: light;
  border: 0;
  padding: 0;
  color: #303450;
  font: 600 14px/1.3 'SF Pro Rounded', Nunito, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  font-variant-numeric: tabular-nums;
  overscroll-behavior: contain;
}

.settings-page {
  --primary: #7154db;
  --dark: #5740b6;
  --muted: #646783;
  width: 100%;
  max-width: none;
  height: 100vh;
  height: 100dvh;
  max-height: none;
  background: var(--study-tint);
  padding: max(11px, env(safe-area-inset-top)) 14px max(19px, env(safe-area-inset-bottom));
  gap: clamp(10px, 5dvh - 23px, 20px);
  flex-direction: column;
}
.settings-page[open] { display: flex; }
.settings-page::backdrop { background: #27254866; }
.settings-page > * { flex-shrink: 0; }

button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: inherit;
  font: inherit;
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  touch-action: manipulation;
}
button:disabled { cursor: default; }
button:focus-visible { outline: 3px solid #3c3692; outline-offset: 3px; }
button:enabled:active { transform: scale(.97); }
svg { display: block; flex: none; overflow: visible; }
.icon {
  width: 19px;
  height: 19px;
  stroke: currentColor;
  stroke-width: 2.4;
  stroke-linecap: round;
  stroke-linejoin: round;
  fill: none;
}

header {
  display: grid;
  grid-template-columns: 44px 1fr 44px;
  align-items: center;
  height: 42px;
}
h2 { margin: 0; text-align: center; font-size: 20px; }
h3 {
  margin: 0;
  font-size: 16px;
  display: flex;
  align-items: center;
  gap: 7px;
  line-height: 23px;
}
h3 svg { width: 22px; height: 22px; }
.panel { border: 1px solid #e3e6ef; border-radius: 21px; background: white; }
.key {
  --edge: #d6dcea;
  --depth: 3px;
  background: white;
  box-shadow: 0 var(--depth) var(--edge);
  border: 1.5px solid var(--edge);
  border-radius: 15px;
  min-height: 46px;
  font-weight: 750;
}
.key:enabled:active { transform: translateY(var(--depth)); box-shadow: none; }
.back {
  --depth: 2px;
  position: relative;
  width: 37px;
  min-height: 35px;
  border-radius: 11px;
}
.back::after { content: ''; position: absolute; inset: -5px; }
.done { background: var(--primary); --edge: var(--dark); border-color: transparent; color: white; font-size: 16px; }

/* 背景预览和缩略图 */
.appearance {
  padding: 14px 13px 13px;
  display: grid;
  gap: clamp(11px, 3dvh - 9px, 16px);
}
.preview, .picture {
  background: var(--study-image) 50% var(--preview-crop) / cover no-repeat;
  position: relative;
}
.preview {
  isolation: isolate;
  display: flex;
  align-items: center;
  justify-content: space-between;
  overflow: hidden;
  border-radius: 14px;
  height: clamp(108px, 20dvh - 26px, 148px);
  padding-inline: 17px;
  box-shadow: inset 0 0 0 1px #45609117;
}
.preview::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, var(--study-tint), transparent 80%);
  opacity: .68;
  z-index: -1;
}
.preview strong { display: block; font-size: 20px; letter-spacing: .3px; font-weight: 800; margin-top: 5px; }
.preview small { color: #555e7f; font-size: 12px; }
.preview svg { height: 82%; aspect-ratio: 1; rotate: 8deg; }
.swatches { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
.swatch {
  flex-direction: column;
  gap: 5px;
  font-size: clamp(11.5px, 3.3vw, 13px);
  line-height: 16px;
  color: var(--muted);
  border-radius: 12px;
}
.picture {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: clamp(49px, min(14vw, 11dvh - 24px), 68px);
  border-radius: 12px;
  box-shadow: inset 0 0 0 1px #4a557322;
}
.picture > svg:first-child { height: 80%; width: 80%; }
.swatch[aria-pressed="true"] { color: var(--dark); font-weight: 750; }
.swatch[aria-pressed="true"] .picture {
  box-shadow: 0 0 0 2px var(--primary), inset 0 0 0 2px white;
}
.picture .icon {
  position: absolute;
  top: -6px;
  right: -4px;
  color: white;
  background: var(--primary);
  border-radius: 50%;
  padding: 3px;
  stroke-width: 3.5;
}

/* 学习偏好 */
.preferences {
  flex-grow: 1;
  padding: 14px 15px 5px;
  display: grid;
  grid-template-rows: 26px repeat(3, minmax(44px, 1fr));
}
.row, .clear {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  justify-content: flex-start;
}
.row + .row { border-top: 1px solid #e6e4ef; }
.row > svg, .clear > svg:first-child { width: 24px; height: 24px; }
.row:disabled { color: var(--muted); }
.row:disabled .switch { opacity: .55; }
.accents {
  display: flex;
  background: #f0eef8;
  border-radius: 12px;
  padding: 3px;
  margin-left: auto;
}
.accents button {
  position: relative;
  font-size: 13px;
  color: var(--muted);
  width: 49px;
  height: 29px;
  border-radius: 9px;
}
.accents button::after { content: ''; position: absolute; inset: -7px 0; }
.accents [aria-pressed="true"] { background: white; color: var(--dark); box-shadow: 0 1px 1px #dad6ea; }
.switch { margin-left: auto; width: 44px; height: 26px; background: #dce0eb; border-radius: 14px; padding: 3px; }
.switch::after { display: block; content: ''; width: 20px; height: 20px; border-radius: 50%; background: white; }
[aria-checked="true"] .switch { background: var(--primary); }
[aria-checked="true"] .switch::after { transform: translateX(18px); }

/* 发音缓存 */
.clear { text-align: left; min-height: 67px; padding: 8px 15px; border-radius: 19px; }
.clear small { display: block; font-size: 12px; font-weight: 500; color: var(--muted); margin-top: 3px; }
.clear .icon:last-child { margin-left: auto; }
.confirmation { width: min(360px, 90%); background: transparent; border-radius: 21px; }
.confirmation::backdrop { background: #27254849; }
.confirmation .panel { padding: 23px 18px 19px; }
.confirmation p { margin-block: 14px; line-height: 1.7; color: var(--muted); font-weight: 500; }
.actions { display: grid; grid-template-columns: 1fr 1.18fr; gap: 11px; }
.confirm { background: #bb4352; --edge: #9d3743; border-color: transparent; color: white; }

@media (min-width: 540px) {
  .settings-page {
    max-width: 470px;
    height: min(840px, 100dvh - 32px);
    border: 1px solid #dae0eb;
    border-radius: 25px;
    padding-inline: 20px;
  }
}
@media (min-height: 740px) and (min-width: 360px) {
  .settings-page { font-size: 15px; padding-inline: 17px; }
  .done { min-height: 52px; }
  .accents button { height: 34px; width: 53px; font-size: 14px; }
  .clear { min-height: 73px; }
  .clear small { font-size: 13px; }
}
@media (max-width: 339px) {
  .settings-page { padding-inline: 10px; }
  .appearance { padding-inline: 10px; }
  .swatch { font-size: 11px; }
  .preview { padding-inline: 12px; }
  .preview strong { font-size: 18px; }
  .preview svg { max-width: 40%; }
  .preferences, .clear { padding-inline: 11px; }
}
@media (max-width: 299px) {
  .swatches { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .row { gap: 5px; }
  .accents button { width: 40px; }
}
@media (prefers-reduced-motion: no-preference) {
  button { transition: box-shadow .12s, transform .12s, background .15s; }
  .switch::after { transition: transform .15s; }
}
</style>
