<template>
  <dialog ref="dialog" class="settings-page card-shadow" aria-labelledby="settings-title"
          @cancel.prevent="onEscape" @close="emit('close')">
    <header class="modal-header">
      <h2 id="settings-title"><span aria-hidden="true">⚙️</span> 设置</h2>
      <button ref="closeButton" type="button" class="cute-btn btn-danger close-btn"
              aria-label="关闭设置" autofocus :disabled="stage === 'clearing'" @click="dialog.close()">✖</button>
    </header>
    <section class="cache-panel">
      <p class="cache-status" role="status">{{ status }}</p>
      <p v-if="stage === 'confirm'">将停止播放和听写，下次播放需联网。</p>
      <p v-else>仅清除发音，保留学习进度和偏好。</p>
      <div class="cache-actions">
        <template v-if="stage === 'confirm'">
          <button ref="cancelButton" type="button" class="cute-btn btn-secondary" @click="cancel">取消</button>
          <button type="button" class="cute-btn btn-danger" @click="clear">清除缓存</button>
        </template>
        <button v-else ref="clearButton" type="button" class="cute-btn btn-danger"
                :disabled="!canClear" @click="confirmClear">清除缓存</button>
      </div>
    </section>
  </dialog>
</template>

<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'

const props = defineProps({
  getCacheInfo: { type: Function, required: true },
  clearCache: { type: Function, required: true },
  isPlaying: Boolean,
})
const emit = defineEmits(['close'])
const dialog = ref(null)
const closeButton = ref(null)
const cancelButton = ref(null)
const clearButton = ref(null)
const stage = ref('loading')
const summary = ref('')
const canClear = computed(() => stage.value === 'ready' || stage.value === 'failed')
const status = computed(() => ({
  loading: '正在读取发音缓存…',
  ready: summary.value,
  empty: '暂无发音缓存',
  unavailable: '本机缓存暂不可用',
  confirm: '确定清除全部发音缓存吗？',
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
    summary.value = `已缓存 ${count} 条发音 · ${formatSize(bytes)}`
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

async function confirmClear() {
  if (!canClear.value) return
  readId++
  stage.value = 'confirm'
  await nextTick()
  cancelButton.value.focus()
}

async function cancel() {
  stage.value = 'ready'
  await nextTick()
  clearButton.value.focus()
  refresh()
}

function onEscape() {
  if (stage.value === 'confirm') cancel()
  else if (stage.value !== 'clearing') dialog.value.close()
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
  closeButton.value.focus()
}
</script>

<style scoped>
.settings-page {
  width: min(90%, 400px);
  padding: 0;
  color: #3d405b;
  overscroll-behavior: contain;
}
.settings-page::backdrop {
  background: rgba(61, 64, 91, 0.7);
  backdrop-filter: blur(4px);
}
.modal-header { padding: 12px 18px 16px; }
h2 { margin: 0; font-size: 21px; font-weight: 900; }
.close-btn { width: 44px; height: 44px; padding: 0; }
.cache-panel {
  padding: 20px 18px 24px;
  font-size: 15px;
  line-height: 1.6;
}
p { margin: 0; text-wrap: pretty; }
.cache-status {
  margin-bottom: 6px;
  font-size: 18px;
  font-weight: 900;
}
.cache-actions { display: flex; gap: 12px; margin-top: 18px; }
.cache-actions button {
  min-height: 48px;
  padding: 8px;
  color: #302f48;
  text-shadow: none;
}
.cache-actions button:disabled {
  background: #e7edf4;
  color: #56637a;
  cursor: not-allowed;
  transform: none;
}
</style>
