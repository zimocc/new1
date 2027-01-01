<template>
  <dialog ref="dialog" aria-labelledby="study-dialog-title" @close="emit('close')" @click.self="dialog.close()">
    <div class="sheet">
      <header>
        <h2 id="study-dialog-title">{{ title }}</h2>
        <button v-if="showTop" type="button" aria-label="回到顶部" title="回到顶部" @click="scrollToTop">
          <StudyIcon name="top" />
        </button>
        <button type="button" aria-label="关闭" autofocus @click="dialog.close()">
          <StudyIcon name="close" />
        </button>
      </header>
      <div v-if="choices" ref="list" class="modal-list" @scroll="showTop = list.scrollTop > 80">
        <button v-for="choice in choices" :key="choice.id" class="modal-item" type="button"
                :aria-current="choice.active" @click="choose(choice.id)">
          <span class="label">{{ choice.label }}</span>
          <span class="detail">{{ choice.detail }}</span>
          <span class="count">{{ choice.count }} 词</span>
          <StudyIcon v-if="choice.active" name="check" />
        </button>
      </div>
      <div v-else class="modal-list help-content" tabindex="0">
        <div class="tap-guide" aria-hidden="true">
          <span><StudyIcon name="prev" />上一个</span>
          <strong>单词卡</strong>
          <span>下一个<StudyIcon name="next" /></span>
        </div>
        <h3>怎么切换单词？</h3>
        <p>点卡片左边看上一个，点右边看下一个。也可以左右滑动，或用键盘方向键。</p>
        <h3>怎么选课？</h3>
        <p>点蓝色书本换教材，点课号选课。向下翻到本课词表，点单词跳转，点喇叭单独试听。</p>
        <h3>想先自己想一想？</h3>
        <p>点「查看本词」只看这一次，再点或切词就收起。点右侧「显示」让每个词都显示答案，点「隐藏」关闭。</p>
        <h3>听发音</h3>
        <p>点音标旁的「英式」或「美式」切换口音。打开「自动发音」后，每次切词都会朗读。</p>
        <h3>听写</h3>
        <p>准备好纸笔，点「听写」。每个词读 3 遍，每遍间隔 2 秒，等 5 秒再读下一个词。点「退出」结束听写。</p>
        <h3>设置</h3>
        <p>点右上角的齿轮更换背景、调整学习偏好或清除发音缓存。清除缓存会停止播放和听写，保留进度和偏好。</p>
      </div>
      <footer v-if="!choices">
        <button type="button" @click="dialog.close()">知道了</button>
      </footer>
    </div>
  </dialog>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import StudyIcon from './StudyIcon.vue'

defineProps({ title: String, choices: Array })
const emit = defineEmits(['choose', 'close'])
const dialog = ref(null)
const list = ref(null)
const showTop = ref(false)

onMounted(() => {
  dialog.value.showModal()
  const selected = list.value?.querySelector('[aria-current="true"]')
  selected?.focus({ preventScroll: true })
  selected?.scrollIntoView({ block: 'center' })
})

function choose(id) {
  dialog.value.close()
  emit('choose', id)
}

function scrollToTop() {
  list.value.firstElementChild?.focus({ preventScroll: true })
  list.value.scrollTop = 0
}
</script>

<style scoped>
dialog {
  padding: 0;
  border: 0;
  border-radius: 22px;
  color: inherit;
  width: min(92vw, 450px);
  max-width: none;
  max-height: none;
  overflow: hidden;
}
dialog::backdrop { background: #193c5d66; }
.sheet {
  display: flex;
  flex-direction: column;
  max-height: 85vh;
  max-height: 85dvh;
}
header {
  display: flex;
  align-items: center;
  padding: 7px 8px 7px 19px;
  border-bottom: 1px solid #e8eff3;
}
h2 { margin: 0 auto 0 0; font-size: 18px; }
button {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  min-height: 44px;
  margin: 0;
  border: 0;
  border-radius: 13px;
  padding: 0;
  color: #466984;
  background: transparent;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}
button:active { background: #e7f5ff; }
:focus-visible { outline: 2px solid #0976d5; outline-offset: -2px; }
.modal-list {
  padding: 12px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #c6dbe9 transparent;
}
.modal-item {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto 19px;
  gap: 2px 8px;
  text-align: left;
  padding: 9px 10px;
  width: 100%;
  font-size: 15px;
  color: inherit;
}
.modal-item + .modal-item { margin-top: 4px; }
.modal-item[aria-current="true"] { background: #e7f5ff; color: #086cb8; }
.modal-item svg { grid-area: 1 / 3 / 3; width: 18px; stroke-width: 3.4; }
.label, .detail { grid-column: 1; overflow-wrap: anywhere; }
.detail, .count { font-weight: 500; font-size: 13px; color: #536e86; }
.count { grid-area: 1 / 2 / 3; }
.help-content { padding: 16px 20px; }
.tap-guide {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  background: #f5f9fc;
  border-radius: 13px;
  color: #466984;
}
.tap-guide span {
  display: flex;
  align-items: center;
  gap: 3px;
  padding: 18px 9px;
  font-size: 13px;
  font-weight: 700;
  color: #076bb7;
  background: #e7f5ff;
  border-radius: inherit;
}
.tap-guide span:last-child { background: #e2f8ea; color: #267342; }
h3 { margin: 16px 0 4px; font-size: 16px; }
p { margin: 0; color: #48647b; font-size: 14px; line-height: 1.7; }
footer { padding: 12px 18px 18px; border-top: 1px solid #e8eff3; }
footer button { width: 100%; color: white; background: #0978d5; box-shadow: 0 3px #075faf; }
footer button:active { background: #096cb9; transform: translateY(3px); box-shadow: none; }
@media (hover: hover) {
  header button:hover, .modal-item:hover { background: #edf6fc; color: #076bb7; }
}
</style>
