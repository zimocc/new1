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
        <h3 class="book"><StudyIcon name="book" />选教材和课程</h3>
        <p>点左上方的「当前教材」换书。点单词卡上的黄色课号贴纸或课程标题选课。</p>
        <h3><StudyIcon name="swap" />切换单词</h3>
        <p>点「上一个」「下一个」或轻点卡片左右两侧。也可以在单词上左右滑动，或按键盘的 ← 和 →。</p>
        <p>往下翻到本课词表，点单词跳转，点喇叭试听。</p>
        <h3 class="answer"><StudyIcon name="show" />看答案</h3>
        <p>点虚线框里的「查看本词」只看这一次。再点答案或换词就会收起。</p>
        <p>点右侧「显示」，每个词都会显示答案。点「隐藏」就能关掉自动显示。</p>
        <h3 class="audio"><StudyIcon name="sound" />听发音</h3>
        <p>点「听发音」朗读当前词。点紫色贴纸切换英式和美式口音。点「手动发音」开启自动朗读，再点「自动发音」关闭。</p>
        <h3 class="dictation"><StudyIcon name="headphones" />练听写</h3>
        <p>准备好纸笔，点右上方的「听写」。每个词读 3 遍，每遍间隔 2 秒，等 5 秒再读下一个词。点「退出听写」结束。</p>
        <h3><StudyIcon name="settings" />设置</h3>
        <p>点右上角的齿轮更换背景、调整学习偏好或清除发音缓存。确认清除会停止播放和听写，保留进度和偏好。</p>
      </div>
      <footer v-if="!choices">
        <button type="button" @click="dialog.close()"><StudyIcon name="check" />知道了</button>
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
  --primary: #7154db;
  --dark: #5740b6;
  --muted: #646783;
  --line: #e3e6ef;
  color-scheme: light;
  padding: 0;
  border: 1px solid var(--line);
  border-radius: 23px;
  box-shadow: 0 3px #d6dcea;
  color: #303450;
  background: white;
  width: min(92vw, 450px);
  max-width: none;
  max-height: none;
  overflow: hidden;
}
dialog::backdrop { background: #27254866; }
.sheet {
  display: flex;
  flex-direction: column;
  max-height: 85vh;
  max-height: 85dvh;
}
header {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 11px 14px 12px 19px;
  border-bottom: 1px solid var(--line);
}
h2 {
  margin: 0 auto 0 0;
  font-size: 19px;
  background: linear-gradient(#ffdb87, #ffdb87) left bottom 2px / 100% 6px no-repeat;
}
button {
  --edge: #d6dcea;
  --depth: 2px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1.5px solid var(--edge);
  border-radius: 15px;
  box-shadow: 0 var(--depth) var(--edge);
  padding: 0;
  color: inherit;
  background: white;
  font: inherit;
  font-weight: 750;
  cursor: pointer;
  touch-action: manipulation;
}
header button {
  position: relative;
  width: 36px;
  height: 35px;
  border-radius: 11px;
}
header button::after { content: ''; position: absolute; inset: -5px; }
button:active { transform: translateY(var(--depth)); box-shadow: none; }
:focus-visible { outline: 3px solid #3c3692; outline-offset: 2px; }
.modal-list {
  padding: 14px 14px 17px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #c8bef6 transparent;
}
.modal-item {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto 20px;
  gap: 3px 8px;
  text-align: left;
  padding: 10px 12px;
  width: 100%;
  font-size: 15px;
  --edge: var(--line);
}
.modal-item + .modal-item { margin-top: 10px; }
.modal-item[aria-current="true"] { --edge: #c8bef6; background: #f0ebff; color: var(--dark); }
.modal-item svg {
  grid-area: 1 / 3 / 3;
  padding: 3px;
  stroke-width: 3.5;
  border-radius: 50%;
  background: var(--primary);
  color: white;
}
.label, .detail { grid-column: 1; overflow-wrap: anywhere; }
.detail, .count { font-weight: 600; font-size: 13px; color: var(--muted); }
.count { grid-area: 1 / 2 / 3; }
.help-content { padding: 17px 19px; outline-offset: -3px; }
h3 {
  display: flex;
  align-items: center;
  gap: 6px;
  width: fit-content;
  padding: 4px 10px;
  margin: 17px 0 6px;
  font-size: 15px;
  border-radius: 10px;
  background: #eeeaff;
  color: var(--dark);
}
.book { margin-top: 0; background: #fff3bf; color: #75450d; }
.answer { background: #d6f8ed; color: #216a59; }
.audio { background: #dcf0ff; color: #20679e; }
.dictation { background: #ffdfd3; color: #913f2c; }
p { margin: 0; font-size: 14px; font-weight: 500; line-height: 1.7; }
p + p { margin-top: 4px; }
footer { padding: 12px 18px 18px; border-top: 1px solid var(--line); }
footer button {
  --depth: 3px;
  --edge: var(--dark);
  width: 100%;
  min-height: 46px;
  font-size: 16px;
  color: white;
  background: var(--primary);
  border-color: transparent;
}
@media (hover: hover) {
  header button:hover, .modal-item[aria-current="false"]:hover { background: #f7f5ff; color: var(--dark); }
}
@media (prefers-reduced-motion: no-preference) {
  button { transition: box-shadow .12s, transform .12s, background .15s; }
}
</style>
