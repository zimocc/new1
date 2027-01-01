<template>
  <main class="kid-app" aria-label="单词学习">
    <div class="study-page">
      <header class="author-info">
        <button type="button" class="key help-btn" aria-label="使用说明" title="使用说明"
                aria-haspopup="dialog" @click="panel = 'help'">
          <StudyIcon name="help" />
        </button>
        <span class="key author-text"><StudyIcon name="pencil" />by zimo</span>
        <button type="button" class="key settings-btn" aria-label="设置" title="设置"
                aria-haspopup="dialog" @click="showSettings = true">
          <StudyIcon name="settings" />
        </button>
      </header>

      <section class="book-row" aria-label="当前教材">
        <button type="button" class="tile book-picker" :title="currentTextbook.name" aria-haspopup="dialog"
                :aria-label="`选择教材，当前为${currentTextbook.name}`" @click="panel = 'books'">
          <StudyIcon name="book" />
          <span><small>当前教材</small><b class="book-title">{{ currentTextbook.name.split('(')[0] }}</b></span>
        </button>
        <button type="button" class="tile dictation-btn" :aria-pressed="isDictating" @click="toggleDictation">
          <StudyIcon name="headphones" />{{ isDictating ? '退出听写' : '听写' }}
        </button>
        <div class="tile totals" :class="{ compact: totalCourses >= 100 }">
          <StudyIcon name="books" />
          <span><small>总课程 / 总单词</small><b>{{ totalCourses }}课 / {{ totalWords }}词</b></span>
        </div>
        <div class="tile lesson-count">
          <StudyIcon name="cards" />
          <span><small>本课单词</small><b class="counter">{{ position }} / {{ validWordList.length }}</b></span>
        </div>
      </section>

      <section class="main-card" aria-label="单词卡" @touchstart.passive="startSwipe"
               @touchend="endSwipe" @touchcancel="swipeStart = null">
        <div class="tap-zone tap-left" aria-hidden="true" @click="tapEdge($event, -1)"></div>
        <div class="tap-zone tap-right" aria-hidden="true" @click="tapEdge($event, 1)"></div>
        <span v-for="p in particles" :key="p.id" class="firework-particle" aria-hidden="true"
              :style="{ left: p.x + 'px', top: p.y + 'px', '--dx': p.dx + 'px', '--dy': p.dy + 'px',
                        '--color': p.color, '--size': p.size + 'px' }"></span>

        <div class="lesson-row">
          <button class="key lesson-picker" type="button" title="选择课程" aria-haspopup="dialog" @click="panel = 'lessons'">
            <StudyIcon name="folder" /><span class="lesson-badge">{{ lessonBadge }}</span>
          </button>
          <button type="button" class="key accent-badge" :aria-label="accentLabel" :title="accentLabel" @click="toggleAccent">
            <StudyIcon name="swap" />{{ isBritish ? '英式' : '美式' }}
          </button>
          <button type="button" class="key auto-sound-badge" role="switch" aria-label="自动发音"
                  :aria-checked="autoPlayEnabled" :disabled="isDictating" @click="toggleAutoPlay">
            <StudyIcon name="sound" />{{ autoPlayEnabled ? '自动发音' : '手动发音' }}
          </button>
        </div>

        <button type="button" class="lesson-title" title="选择课程" aria-haspopup="dialog" @click="panel = 'lessons'">
          <StudyIcon name="shine" />
          <span class="lesson-name" lang="en" :style="{ '--length': currentLessonData.name.length }">
            <template v-for="(part, index) in currentLessonData.name.split('/')" :key="index">
              <template v-if="index">/<wbr></template>{{ part }}
            </template>
          </span>
          <StudyIcon name="shine" />
        </button>
        <Transition name="toast">
          <span v-if="toastMessage" class="toast-notification" role="status">{{ toastMessage }}</span>
        </Transition>

        <template v-if="currentWordData">
          <div class="word-display" aria-live="polite" aria-atomic="true">
            <Transition :name="slideName" :css="enableWordSlide" @before-leave="disableLeaving">
              <div class="word-info-animated" :key="currentWordKey">
                <h1 class="word-text" lang="en" :style="{ '--length': currentWordData.word.length }">
                  {{ currentWordData.word }}
                </h1>
                <span class="word-phonetics" lang="en">{{ getPhonetic(currentWordData) }}</span>
                <span class="word-pos-tag">{{ partOfSpeech }}</span>
              </div>
            </Transition>
          </div>

          <button type="button" class="key play-sound" :aria-busy="isPlaying" :aria-disabled="isPlaying"
                  @click="playSpeech(currentWordData.word)">
            <StudyIcon name="sound" />{{ isPlaying ? (isBritish ? '英式发音中' : '美式发音中') : '听发音' }}
          </button>
          <div class="answer-row">
            <Transition :name="slideName" :css="autoShowAnswerEnabled && enableWordSlide" @before-leave="disableLeaving">
              <div class="meaning-panel" :key="meaningSlideKey">
                <button type="button" class="meaning-box" :disabled="autoShowAnswerEnabled"
                        :class="{ long: isMeaningVisible && currentWordData.cn.length > 5 }"
                        :aria-expanded="isMeaningVisible" @click="toggleMeaning">
                  <span v-if="isMeaningVisible" class="meaning-text">{{ currentWordData.cn }}</span>
                  <span v-else class="reveal-word">查看本词</span>
                </button>
                <button type="button" class="auto-answer-switch" role="switch" aria-label="自动显示中文答案"
                        :title="autoShowAnswerEnabled ? '关闭自动显示答案' : '开启自动显示答案'"
                        :aria-checked="autoShowAnswerEnabled" @click="toggleAutoAnswer">
                  <StudyIcon name="show" />{{ autoShowAnswerEnabled ? '隐藏' : '显示' }}
                </button>
              </div>
            </Transition>
          </div>
        </template>
        <p v-else class="empty">本课没有单词，请选择其他课程。</p>
        <nav class="actions-row" aria-label="切换单词">
          <button type="button" class="key" :disabled="isFirstWordGlobal" @click="prevWord">
            <StudyIcon name="prev" />上一个
          </button>
          <button type="button" class="key next" :disabled="isLastWordGlobal" @click="nextWord">
            下一个<StudyIcon name="next" />
          </button>
        </nav>
      </section>
    </div>

    <section class="list-section" aria-label="本课词表">
      <h2><StudyIcon name="cards" />本课单词 <small>{{ validWordList.length }} 词</small></h2>
      <div class="list-scroll-container" ref="wordListContainer">
        <div v-for="(item, idx) in validWordList" :key="idx" class="word-list-box"
             :class="{ 'active-word': idx === currentWordIdx }">
          <button class="word-list-left" type="button" :aria-current="idx === currentWordIdx" @click="selectWord(idx)">
            <span class="list-index">{{ idx + 1 }}</span>
            <span lang="en">
              <span class="list-word">{{ item.word }}</span>
              <span class="list-phonetics">{{ getPhonetic(item) }}</span>
            </span>
          </button>
          <button type="button" class="play-icon" :aria-label="`试听 ${item.word}`"
                  :aria-busy="isPlaying && speechPlayer.currentText === item.word" @click="playSpeech(item.word)">
            <StudyIcon name="sound" />
          </button>
        </div>
      </div>
    </section>

    <StudyDialog v-if="panel" :title="panelTitle" :choices="choices" @choose="choose" @close="closePanel" />
    <SettingsPage v-if="showSettings" v-model:background="background" :accent="accent"
                  :auto-play="autoPlayEnabled" :auto-answer="autoShowAnswerEnabled" :is-dictating="isDictating"
                  :get-cache-info="speechPlayer.getCacheInfo" :clear-cache="clearSpeechCache" :is-playing="isPlaying"
                  @toggle-accent="toggleAccent" @toggle-auto-play="toggleAutoPlay"
                  @toggle-auto-answer="toggleAutoAnswer" @close="showSettings = false" />
  </main>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick, onUnmounted } from 'vue'
import { data as nce1 } from './data/nce1.js'
import { data as p3A } from './data/3A.js'
import { data as p3B } from './data/3B.js'
import { data as p4A } from './data/4A.js'
import { data as p4B } from './data/4B.js'
import { data as ns1A } from './data/1Ans.js'
import { data as ns1B } from './data/1Bns.js'
import { data as ns2A } from './data/2Ans.js'
import { data as ns2B } from './data/2Bns.js'
import { getBritishPhonetic } from './data/britishPhonetics.js'
import { createSpeechPlayer, normalizeAccent } from './speech.js'
import { readPreference, savePreference } from './preferences.js'
import { useBackground } from './backgrounds.js'
import './backgrounds.css'
import SettingsPage from './SettingsPage.vue'
import StudyDialog from './StudyDialog.vue'
import StudyIcon from './StudyIcon.vue'

const textbooks = [
  { id: '1Ans', name: '一年级上册(新启航)', type: 'primary', data: ns1A },
  { id: '1Bns', name: '一年级下册(新启航)', type: 'primary', data: ns1B },
  { id: '2Ans', name: '二年级上册(新启航)', type: 'primary', data: ns2A },
  { id: '2Bns', name: '二年级下册(新启航)', type: 'primary', data: ns2B },
  { id: '3A', name: '三年级上册(人教PEP)', type: 'primary', data: p3A },
  { id: '3B', name: '三年级下册(人教PEP)', type: 'primary', data: p3B },
  { id: '4A', name: '四年级上册(人教PEP)', type: 'primary', data: p4A },
  { id: '4B', name: '四年级下册(人教PEP)', type: 'primary', data: p4B },
  { id: 'nce1', name: '新概念一册', type: 'nce', data: nce1 }
]

const background = useBackground()
const savedBook = readPreference('current_textbook')
const currentTextbookId = ref(textbooks.find(t => t.id === savedBook)?.id || textbooks[0].id)
const currentTextbook = computed(() => textbooks.find(t => t.id === currentTextbookId.value))
const currentData = computed(() => currentTextbook.value.data)
const currentLessonIdx = ref(0)
const currentWordIdx = ref(0)
const showMeaning = ref(false)
const isDictating = ref(false)
const autoPlayEnabled = ref(readPreference('auto_play_enabled') === 'true')
const autoShowAnswerEnabled = ref(readPreference('auto_show_answer_enabled') === 'true')
const accent = ref(normalizeAccent(readPreference('pronunciation_accent')))
const isBritish = computed(() => accent.value === 'uk')
const accentLabel = computed(() => isBritish.value ? '当前为英式发音，切换到美式' : '当前为美式发音，切换到英式')
const getPhonetic = item => isBritish.value ? getBritishPhonetic(item) : item.phoneticSymbol
let dictationTimer = null

// 课号按教材原始编号显示，进度按数组下标保存，附录仍参与切词和听写。
const isAppendix = lesson => lesson.unit === '附录'
const countCourses = data => data.filter(lesson => !isAppendix(lesson)).length
const countWords = data => data.reduce((count, lesson) => count + lesson.words.length, 0)
const totalCourses = computed(() => countCourses(currentData.value))
const totalWords = computed(() => countWords(currentData.value))
const currentLessonData = computed(() => currentData.value[currentLessonIdx.value])
const lessonBadge = computed(() => {
  const lesson = currentLessonData.value
  return isAppendix(lesson) ? lesson.unit : `第 ${lesson.lesson || lesson.unit} 课`
})
const validWordList = computed(() => currentLessonData.value.words)
const currentWordData = computed(() => validWordList.value[currentWordIdx.value])
const position = computed(() => currentWordData.value ? currentWordIdx.value + 1 : 0)
const currentWordKey = computed(() => `${currentTextbookId.value}-${currentLessonIdx.value}-${currentWordIdx.value}`)
const isFirstWordGlobal = computed(() => currentLessonIdx.value === 0 && currentWordIdx.value === 0)
const isLastWordGlobal = computed(() =>
  currentLessonIdx.value === currentData.value.length - 1 && currentWordIdx.value >= validWordList.value.length - 1
)

// 词性映射表
const posMap = {
  'n.': '名词',
  'v.': '动词',
  'pron.': '代词',
  'adj.': '形容词',
  'adv.': '副词',
  'num.': '数词',
  'art.': '冠词',
  'prep.': '介词',
  'conj.': '连词',
  'int.': '感叹词',
  'phrase': '短语',
  'phr.': '短语',
  'contr.': '缩略词',
  'det.': '限定词',
  'modal v.': '情态动词',
  'possessive adj.': '物主代词',
  'possessive adjective': '物主代词',
  'int./adj.': '感/形',
  'adj./n.': '形/名',
  'adj./pron.': '形/代',
  'n./adj.': '名/形',
  'v./adj.': '动/形',
  'adv./adj.': '副/形',
  'n./adv.': '名/副',
  'pron./det.': '代/限',
  'int./v.': '感/动',
  'adv./int.': '副/感',
  'adj./int.': '形/感',
  'v./n.': '动/名',
  'det./pron.': '限/代',
  'int./n.': '感/名',
  'v./int.': '动/感',
  'prep./adv.': '介/副',
  'conj./adv.': '连/副',
  'det./adv.': '限/副',
  'adj. & n.': '形&名',
  'adj.&n.': '形&名',
  'adv. & pron.': '副&代',
  'n. & adj.': '名&形',
  'n. / adv.': '名/副',
  'v. & n.': '动&名'
}
const partOfSpeech = computed(() => {
  const pos = currentWordData.value?.partSpeech || ''
  return posMap[pos] ? `${pos} ${posMap[pos]}` : pos
})

// 课程、教材和帮助共用一个原生弹窗。设置页另有自己的返回和确认流程。
const showSettings = ref(false)
const panel = ref(readPreference('help_shown') ? null : 'help')
const panelTitle = computed(() => ({
  books: '选择教材',
  lessons: '选择课程',
  help: '使用说明',
})[panel.value])
const choices = computed(() => {
  if (panel.value === 'books') {
    return textbooks.map(book => {
      const count = countCourses(book.data)
      const unit = book.type === 'nce' ? '课' : '单元'
      return {
        id: book.id,
        label: book.name,
        detail: `${count} ${unit}${count < book.data.length ? ' + 附录' : ''}`,
        count: countWords(book.data),
        active: book.id === currentTextbookId.value,
      }
    })
  }
  if (panel.value === 'lessons') {
    return currentData.value.map((lesson, index) => ({
      id: index,
      label: getLessonLabel(index),
      detail: lesson.name,
      count: lesson.words.length,
      active: index === currentLessonIdx.value,
    }))
  }
})

function getLessonLabel(index) {
  const lesson = currentData.value[index]
  if (isAppendix(lesson)) return lesson.unit
  return lesson.lesson ? `Lesson ${lesson.lesson}` : `Unit ${lesson.unit}`
}

function choose(id) {
  if (panel.value === 'books' && id === currentTextbookId.value) return
  clearTimeout(toastTimer)
  toastMessage.value = ''
  if (isDictating.value) stopDictation()
  enableWordSlide.value = false
  showMeaning.value = false
  if (panel.value === 'books') {
    currentTextbookId.value = id
    savePreference('current_textbook', id)
    loadProgress()
  } else {
    currentLessonIdx.value = id
    currentWordIdx.value = 0
  }
}

function closePanel() {
  if (panel.value === 'help') savePreference('help_shown', 'true')
  panel.value = null
}

watch(() => Boolean(panel.value || showSettings.value), open => {
  document.body.style.overflow = document.documentElement.style.overflow = open ? 'hidden' : ''
}, { immediate: true })

const toastMessage = ref('')
let toastTimer
function showToast(message) {
  toastMessage.value = message
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { toastMessage.value = '' }, 1800)
}

// 烟花粒子效果
const particles = ref([])
let particleId = 0

const createFirework = (event) => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const card = event.currentTarget.closest('.main-card')
  if (!card) return
  const rect = card.getBoundingClientRect()
  const x = event.clientX - rect.left
  const y = event.clientY - rect.top
  const colors = ['#ff7675', '#fdcb6e', '#74b9ff', '#a29bfe', '#55efc4', '#fab1a0', '#fd79a8']
  const batch = []
  for (let i = 0; i < 8; i++) {
    const angle = (Math.PI * 2 / 8) * i + (Math.random() - 0.5) * 0.8
    const dist = 20 + Math.random() * 25
    batch.push({
      id: ++particleId,
      x, y,
      dx: Math.cos(angle) * dist,
      dy: Math.sin(angle) * dist,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: 5 + Math.random() * 5
    })
  }
  particles.value.push(...batch)
  setTimeout(() => {
    const ids = new Set(batch.map(p => p.id))
    particles.value = particles.value.filter(p => !ids.has(p.id))
  }, 600)
}

// 在首次渲染前恢复进度，切换教材时也读取该教材自己的进度。
const slideDirection = ref('next')
const slideName = computed(() => `word-slide-${slideDirection.value}`)
const enableWordSlide = ref(false)
const meaningSlideKey = ref(0)

function disableLeaving(element) {
  // 正在滑出的按钮不能再接收点按或键盘焦点。
  element.inert = true
}

function loadProgress() {
  const id = currentTextbookId.value
  const lesson = Number(readPreference(`${id}_progress_lesson`))
  const word = Number(readPreference(`${id}_progress_word`))
  currentLessonIdx.value = Number.isInteger(lesson) && currentData.value[lesson] ? lesson : 0
  const last = Math.max(validWordList.value.length - 1, 0)
  currentWordIdx.value = Number.isInteger(word) ? Math.max(0, Math.min(word, last)) : 0
}
loadProgress()

watch(autoPlayEnabled, enabled => savePreference('auto_play_enabled', enabled))
watch(currentWordKey, () => {
  const id = currentTextbookId.value
  savePreference(`${id}_progress_lesson`, currentLessonIdx.value)
  savePreference(`${id}_progress_word`, currentWordIdx.value)
  showMeaning.value = false
  // 仅在常显且滑动切词时更换节点。开关本身留在原位，以保留键盘焦点。
  if (enableWordSlide.value && autoShowAnswerEnabled.value) meaningSlideKey.value++
  if (!isDictating.value && autoPlayEnabled.value) playSpeech(currentWordData.value?.word, true)
})

// 只滚动词表内部，不改变整页的位置。
const wordListContainer = ref(null)
function revealListItem() {
  const list = wordListContainer.value
  const active = list?.querySelector('.active-word')
  if (!active) return
  const bounds = list.getBoundingClientRect()
  const item = active.getBoundingClientRect()
  if (item.top < bounds.top) list.scrollTop += item.top - bounds.top
  if (item.bottom > bounds.bottom) list.scrollTop += item.bottom - bounds.bottom
}
watch([currentWordKey, accent], revealListItem, { flush: 'post' })

// 播放状态控制器
const isPlaying = ref(false)
const speechPlayer = createSpeechPlayer(playing => { isPlaying.value = playing })
const playSpeech = (text, forceOverride = false) => speechPlayer.play(text, accent.value, forceOverride)

const toggleAccent = () => {
  accent.value = isBritish.value ? 'us' : 'uk'
  savePreference('pronunciation_accent', accent.value)

  if (isDictating.value) {
    startDictation()
    return
  }
  // 词表试听的单词可能与主卡不同，切换口音时优先重读正在播放的词。
  const text = speechPlayer.currentText || (autoPlayEnabled.value && currentWordData.value?.word)
  if (text) playSpeech(text, true)
}

const toggleAutoAnswer = () => {
  autoShowAnswerEnabled.value = !autoShowAnswerEnabled.value
  showMeaning.value = false
  savePreference('auto_show_answer_enabled', autoShowAnswerEnabled.value)
}

const toggleMeaning = () => {
  if (autoShowAnswerEnabled.value) return
  showMeaning.value = !showMeaning.value
}

const isMeaningVisible = computed(() => autoShowAnswerEnabled.value || showMeaning.value)

const toggleAutoPlay = async () => {
  if (isDictating.value) return

  autoPlayEnabled.value = !autoPlayEnabled.value
  if (!autoPlayEnabled.value) return

  await nextTick()
  await playSpeech(currentWordData.value?.word, true)
}

const executeNext = () => {
  enableWordSlide.value = true
  slideDirection.value = 'next'
  if (currentWordIdx.value < validWordList.value.length - 1) {
    currentWordIdx.value++
  } else if (currentLessonIdx.value < currentData.value.length - 1) {
    currentLessonIdx.value++
    currentWordIdx.value = 0
    showToast(getLessonLabel(currentLessonIdx.value))
  }
}

const nextWord = () => {
  if (isDictating.value) stopDictation()
  if (isLastWordGlobal.value) return showToast('已经是最后一个单词了')
  executeNext()
}

const prevWord = () => {
  if (isDictating.value) stopDictation()
  if (isFirstWordGlobal.value) return showToast('已经是第一个单词了')
  enableWordSlide.value = true
  slideDirection.value = 'prev'
  if (currentWordIdx.value > 0) {
    currentWordIdx.value--
  } else {
    currentLessonIdx.value--
    currentWordIdx.value = Math.max(validWordList.value.length - 1, 0)
    showToast(getLessonLabel(currentLessonIdx.value))
  }
}

const selectWord = (idx) => {
  if (isDictating.value) stopDictation()
  enableWordSlide.value = true
  slideDirection.value = idx > currentWordIdx.value ? 'next' : 'prev'
  currentWordIdx.value = idx
}

function tapEdge(event, direction) {
  createFirework(event)
  direction < 0 ? prevWord() : nextWord()
}

// 只在明确的横滑手势结束时拦截后续 click，保留纵向页面滚动和点按切词。
let swipeStart = null
function startSwipe(event) {
  swipeStart = event.touches.length === 1 && !event.target.closest('button:not(.lesson-title)') ? event.touches[0] : null
}

function endSwipe(event) {
  if (!swipeStart) return
  const { clientX, clientY } = event.changedTouches[0]
  const dx = clientX - swipeStart.clientX
  const dy = clientY - swipeStart.clientY
  swipeStart = null
  if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(dy) * 1.5) return
  if (event.cancelable) event.preventDefault()
  dx < 0 ? nextWord() : prevWord()
}

function onKeydown(event) {
  if (panel.value || showSettings.value || event.altKey || event.ctrlKey || event.metaKey) return
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
  event.preventDefault()
  event.key === 'ArrowLeft' ? prevWord() : nextWord()
}

let dictationInstance = 0

const stopDictation = () => {
  isDictating.value = false
  dictationInstance++
  clearTimeout(dictationTimer)
  speechPlayer.stop()
}

const clearSpeechCache = () => {
  stopDictation()
  return speechPlayer.clearCache()
}

const startDictation = () => {
  autoPlayEnabled.value = false
  isDictating.value = true
  clearTimeout(dictationTimer)
  const cycleId = ++dictationInstance

  const readWord = async (repeat = 1) => {
    const text = currentWordData.value?.word
    if (!text) return stopDictation()

    await playSpeech(text, true)
    // 停止听写或切换口音时，旧播放结束后不能再安排下一遍。
    if (cycleId !== dictationInstance) return

    if (repeat < 3) {
      dictationTimer = setTimeout(() => readWord(repeat + 1), 2000)
    } else {
      dictationTimer = setTimeout(() => {
        executeNext()
        readWord()
      }, 5000)
    }
  }
  readWord()
}

const toggleDictation = () => {
  if (isDictating.value) stopDictation()
  else startDictation()
}

onMounted(() => {
  revealListItem()
  window.addEventListener('keydown', onKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = document.documentElement.style.overflow = ''
  clearTimeout(toastTimer)
  stopDictation()
})
</script>

<style>
html, body {
  margin: 0;
  color-scheme: light;
  color: #303450;
  font: 600 14px/1.3 "SF Pro Rounded", "Nunito", "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  font-variant-numeric: tabular-nums;
  -webkit-font-smoothing: antialiased;
  -webkit-text-size-adjust: 100%;
  -webkit-tap-highlight-color: transparent;
}
*, *::before, *::after { box-sizing: border-box; }
</style>

<style scoped src="./study.css"></style>
