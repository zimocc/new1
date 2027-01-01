<template>
  <dialog ref="dialog" class="settings-page card-shadow" aria-labelledby="settings-title" @close.self="emit('close')">
    <header class="modal-header">
      <h2 id="settings-title"><UiIcon name="settings" /> 设置</h2>
      <button ref="closeButton" type="button" class="cute-btn btn-danger close-btn"
              aria-label="关闭设置" autofocus @click="dialog.close()">
        <UiIcon name="close" />
      </button>
    </header>

    <div class="settings-body">
      <section>
        <h3>学习背景</h3>
        <div class="swatches" role="group" aria-label="选择学习背景">
          <button v-for="(name, id) in backgrounds" :key="id" class="swatch" type="button"
                  :data-background="id" :aria-pressed="background === id" @click="background = id">
            <span class="picture"></span>
            <span class="caption">{{ name }}</span>
            <svg v-if="background === id" class="check" viewBox="0 0 28 28" aria-hidden="true">
              <path d="M6 14l5 5Q15 13 22 8" fill="none" stroke="currentColor"
                    stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
        </div>
      </section>

      <section class="preferences">
        <h3>学习偏好</h3>
        <div class="row">
          <UiIcon class="preference-icon" name="globe" /> 英语口音
          <div class="accents" role="group" aria-label="英语口音">
            <button v-for="(label, id) in accents" :key="id" type="button"
                    :aria-pressed="accent === id" @click="accent !== id && emit('toggle-accent')">
              {{ label }}
            </button>
          </div>
        </div>
        <button type="button" class="row" role="switch" :aria-checked="autoPlay"
                :disabled="isDictating" @click="emit('toggle-auto-play')">
          <UiIcon class="preference-icon" name="sound" /> 自动发音
          <small v-if="isDictating">听写中</small>
          <span class="switch" aria-hidden="true">{{ autoPlay ? '开' : '关' }}</span>
        </button>
        <button type="button" class="row" role="switch" :aria-checked="autoAnswer" @click="emit('toggle-auto-answer')">
          <UiIcon class="preference-icon" name="show" /> 自动显示答案
          <span class="switch" aria-hidden="true">{{ autoAnswer ? '开' : '关' }}</span>
        </button>
      </section>

      <footer class="cache-panel">
        <UiIcon class="preference-icon" name="box" />
        <div>发音缓存<small role="status">{{ status }}</small></div>
        <button ref="clearButton" type="button" class="cute-btn btn-danger clear" aria-haspopup="dialog"
                :disabled="!canClear" @click="confirmClear">清除缓存</button>
      </footer>
    </div>

    <dialog ref="confirmation" class="confirmation card-shadow" aria-labelledby="cache-title"
            aria-describedby="cache-detail" @cancel.stop.prevent="cancel">
      <h3 id="cache-title">清除全部发音缓存？</h3>
      <p id="cache-detail">清除后将停止播放和听写，下次播放需要联网。学习进度、背景和偏好都会保留。</p>
      <div class="actions">
        <button type="button" class="cute-btn btn-secondary" :disabled="stage === 'clearing'" @click="cancel">取消</button>
        <button type="button" class="cute-btn btn-danger" :disabled="stage === 'clearing'" @click="clear">
          {{ stage === 'clearing' ? '清除中…' : '确认清除' }}
        </button>
      </div>
    </dialog>
  </dialog>
</template>

<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { backgrounds } from './backgrounds.js'
import UiIcon from './UiIcon.vue'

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
const closeButton = ref(null)
const confirmation = ref(null)
const clearButton = ref(null)
const stage = ref('loading')
const summary = ref('')
const canClear = computed(() => stage.value === 'ready' || stage.value === 'failed')
const status = computed(() => ({
  loading: '正在读取发音缓存…',
  ready: summary.value,
  empty: '暂无发音缓存',
  unavailable: '本机缓存暂不可用',
  confirm: summary.value,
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
  await nextTick()
  confirmation.value.close()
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
  else closeButton.value.focus()
}
</script>

<style scoped>
dialog {
  --ink: #3d405b;
  --gutter: clamp(12px, 4.5vw, 20px);
  width: min(92%, 420px);
  max-width: none;
  max-height: calc(100vh - 32px);
  max-height: calc(100dvh - 32px);
  padding: 0;
  color: var(--ink);
  font-weight: 900;
  overscroll-behavior: contain;
}
dialog::backdrop {
  background: rgba(61, 64, 91, 0.7);
  -webkit-backdrop-filter: blur(4px);
  backdrop-filter: blur(4px);
}
.settings-page[open] { display: flex; flex-direction: column; overflow: hidden; }
.modal-header { flex: none; padding: 12px var(--gutter) 16px; }
h2, h3 { margin: 0; font-weight: 900; }
h2 { font-size: 22px; }
h3 { font-size: 19px; line-height: 1.4; }
.settings-body {
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #b2bec3 transparent;
}
section { padding: 18px var(--gutter) 0; }
section h3 {
  text-decoration: underline 6px #a29bfe;
  text-underline-offset: 0.22em;
  text-decoration-skip-ink: none;
}
:where(button:not(.cute-btn)) {
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
  touch-action: manipulation;
}
button:focus-visible { outline: 3px solid #0972ce; outline-offset: 3px; }
button:disabled { cursor: not-allowed; }
.close-btn { width: 44px; height: 44px; padding: 0; }

/* 每张小卡截取学习背景原图中最有辨识度的局部。 */
.swatches {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px 12px;
  margin-block: 18px 9px;
}
.swatch {
  position: relative;
  border: 4px solid var(--ink);
  border-radius: 15px;
  box-shadow: 0 4px var(--ink);
  background: var(--paper);
  font-size: 15px;
}
.picture {
  display: block;
  border-radius: 11px 11px 0 0;
  height: clamp(48px, 9vh, 78px);
  background: var(--study-image) center var(--preview-crop) / cover no-repeat;
}
.swatch[data-background="notebook"] { --paper: #d6e8ff; }
.swatch[data-background="notebook"] .picture { background-size: 235%; background-position-x: left; }
.swatch[data-background="sky"] { --paper: #b4edff; }
.swatch[data-background="sky"] .picture { background: var(--study-wide) left top / 140% 265% no-repeat; }
.swatch[data-background="confetti"] { --paper: #ffd6a7; }
.swatch[data-background="confetti"] .picture { background-size: 150%; }
.swatch[data-background="garden"] { --paper: #96f7e4; }
.caption {
  display: block;
  padding: 4px 0;
  border-top: 3px solid var(--ink);
  line-height: 1.35;
}
.swatch[aria-pressed="true"] {
  background: #fee685;
  transform: translateY(3px);
  box-shadow: 0 1px var(--ink);
}
.swatch:active { transform: translateY(4px); box-shadow: none; }
.check {
  position: absolute;
  top: -12px;
  right: -10px;
  width: 34px;
  height: 34px;
  background: #fee685;
  border: 3px solid var(--ink);
  border-radius: 50%;
  box-shadow: 1px 2px var(--ink);
  transform: rotate(-6deg);
}

/* 学习偏好 */
.preferences { padding-bottom: 10px; }
.preferences h3 { margin-bottom: 10px; }
.row, .cache-panel {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  min-height: clamp(56px, 7.6vh, 66px);
  font-size: 17px;
}
.row + .row { border-top: 2px dashed #dfe3ee; }
.preference-icon { font-size: 22px; }
.accents, .switch {
  display: flex;
  margin-left: auto;
  border: 4px solid var(--ink);
  box-shadow: 0 3px var(--ink);
}
.accents { border-radius: 12px; background: var(--ink); gap: 3px; }
.accents button {
  position: relative;
  width: clamp(48px, 15vw, 64px);
  min-height: 36px;
  font-size: 16px;
  background: #fff;
}
.accents button::before { content: ''; position: absolute; inset: -4px 0; }
.accents button:first-child { border-radius: 8px 0 0 8px; }
.accents button:last-child { border-radius: 0 8px 8px 0; }
.accents button:first-child[aria-pressed="true"] { background: #ffd6a7; }
.accents button:last-child[aria-pressed="true"] { background: #96f7e4; }
.switch {
  position: relative;
  align-items: center;
  justify-content: flex-end;
  flex: none;
  width: 70px;
  height: 36px;
  border-radius: 20px;
  padding-inline: 10px;
  background: #e3e8f0;
  font-size: 15px;
}
.switch::before {
  content: '';
  position: absolute;
  left: 2px;
  box-sizing: border-box;
  width: 24px;
  height: 24px;
  border: 3px solid var(--ink);
  background: #fff;
  border-radius: 50%;
}
[aria-checked="true"] .switch { justify-content: flex-start; background: #74b9ff; }
[aria-checked="true"] .switch::before { transform: translateX(34px); }
.row:disabled { color: #646d83; }
.row:disabled .switch { opacity: .55; }
.row:enabled:active .switch, .accents:active { transform: translateY(3px); box-shadow: none; }

/* 发音缓存与二次确认 */
.cache-panel {
  background: #fff9e4;
  border-top: 4px solid var(--ink);
  padding: 14px var(--gutter) 18px;
}
small { font-size: 13px; color: #586079; font-weight: bold; }
.cache-panel small { display: block; margin-top: 2px; font-variant-numeric: tabular-nums; }
.confirmation {
  width: min(88%, 354px);
  padding: 20px var(--gutter) 24px;
}
.confirmation p { margin: 12px 0 18px; line-height: 1.7; font-weight: 500; }
.actions { display: flex; gap: 12px; }
.actions button, .clear {
  min-height: 44px;
  padding: 8px;
  color: #302f48;
  text-shadow: none;
  border-radius: 12px;
}
.clear { flex: none; margin-left: auto; padding-inline: 12px; font-size: 15px; }
.cute-btn:disabled {
  background: #e7edf4;
  color: #56637a;
  transform: none;
  box-shadow: 0 2px var(--ink) !important;
}
@media (max-width: 359px) {
  dialog { --gutter: 12px; }
  .row, .cache-panel { font-size: 15px; gap: 6px; }
  .clear { padding-inline: 8px; font-size: 14px; }
  .preference-icon { font-size: 19px; }
  small { font-size: 12px; }
}
@media (max-height: 720px) {
  .modal-header { padding-block: 8px 12px; }
  section { padding-top: 12px; }
  .swatches { margin-top: 15px; }
  .picture { height: 48px; }
  .cache-panel { padding-block: 10px 14px; }
}
@media (max-height: 660px) and (orientation: portrait) {
  .settings-page { max-height: calc(100dvh - 24px); }
  .modal-header { padding-block: 6px 10px; }
  section { padding-top: 8px; }
  section h3 { font-size: 17px; text-decoration-thickness: 5px; }
  .swatches { margin-block: 12px 4px; gap: 13px 10px; }
  .swatch { font-size: 14px; }
  .caption { padding: 2px 0; }
  .picture { height: max(34px, 6vh); }
  .preferences h3 { margin-bottom: 6px; }
  .preferences { padding-bottom: 4px; }
  .row + .row { min-height: 50px; }
  .cache-panel { padding-block: 6px 10px; }
}
@media (prefers-reduced-motion: no-preference) {
  .swatch, .switch, .accents { transition: transform .1s, box-shadow .1s, background-color .15s; }
  .switch::before { transition: transform .15s; }
}
</style>
