<template>
  <div class="kid-app" v-if="currentData && currentData.length">
    
    <!-- 作者信息 -->
    <div class="author-info">
      <span class="author-text"><UiIcon name="pencil" /> by zimo</span>
      <button type="button" class="settings-btn" aria-label="设置" title="设置"
              aria-haspopup="dialog" @click="showSettings = true">
        <span><UiIcon name="settings" /></span>
      </button>
    </div>

    <!-- 头部可爱统计板块 -->
    <header class="stats-grid">
      <div class="stat-box box-yellow clickable-badge" @click="showTextbookModal = true">
        <!-- 玩法说明按钮 -->
        <button type="button" class="cute-btn help-btn" aria-label="使用说明" @click.stop="showHelpModal = true">
          <UiIcon name="help" />
        </button>
        <StatIcon class="stat-icon" name="book" />
        <div class="stat-content">
          <span class="stat-label">当前教材</span>
          <span class="stat-value" :title="currentTextbook.name">{{ currentTextbook.name.length > 5 ? currentTextbook.name.slice(0, 5) : currentTextbook.name }}</span>
        </div>
      </div>
      <button class="cute-btn btn-danger dictation-btn" :class="isDictating ? 'btn-danger-active' : 'dictation-start'" @click="toggleDictation">
        <template v-if="isDictating"><UiIcon name="stop" />停止听写</template>
        <template v-else><StatIcon class="stat-icon" name="headphones" />听写</template>
      </button>
      <div class="stat-box box-pink">
        <StatIcon class="stat-icon" name="books" />
        <div class="stat-content">
           <span class="stat-label">总课程/总单词</span>
           <span class="stat-value">{{ totalCourses }}课/{{ totalWords }}词</span>
        </div>
      </div>
      <div class="stat-box box-green">
        <StatIcon class="stat-icon" name="cards" />
        <div class="stat-content">
           <span class="stat-label">本课单词</span>
           <span class="stat-value">{{ currentLessonProgressStr }}</span>
        </div>
      </div>
    </header>

    <!-- 学习主舞台 -->
    <main class="learning-section">
      <div class="main-card card-shadow">
        <!-- 左侧/右侧点击热区（带烟花反馈） -->
        <div class="tap-zone tap-left" @click="tapPrev($event)"></div>
        <div class="tap-zone tap-right" @click="tapNext($event)"></div>

        <!-- 烟花粒子 -->
        <div class="firework-particle" v-for="p in particles" :key="p.id"
             :style="{
               left: p.x + 'px',
               top: p.y + 'px',
               '--dx': p.dx + 'px',
               '--dy': p.dy + 'px',
               '--color': p.color,
               '--size': p.size + 'px'
             }"></div>

        <div class="lesson-controls">
          <button type="button" class="lesson-badge clickable-badge" @click="openModal">
            <UiIcon name="folder" /> {{ lessonBadge }}
          </button>
          <button type="button" class="accent-badge" :class="{'accent-british': isBritish}"
                  :aria-label="accentLabel" :title="accentLabel" @click="toggleAccent">
            <UiIcon name="swap" />
            {{ isBritish ? '英式' : '美式' }}
          </button>
          <button class="auto-sound-badge"
                  :class="{'auto-sound-badge-active': autoPlayEnabled}"
                  @click="toggleAutoPlay">
            <UiIcon name="sound" /> {{ autoPlayEnabled ? '关闭发音' : '自动发音' }}
          </button>
        </div>
        <!-- 切课时连同标题容器一起替换，避免上一课的退场动画与新提示重叠。 -->
        <div class="lesson-name-wrapper" :key="`${currentTextbookId}-${currentLessonIdx}`">
          <Transition name="toast-pop" appear>
            <div v-if="toast" class="toast-notification" :class="{ 'lesson-toast': toast.icon === 'folder' }" role="status">
              <StatIcon v-if="toast.icon === 'book'" name="book" />
              <UiIcon v-else :name="toast.icon" />
              {{ toast.message }}
            </div>
          </Transition>
          <h2 class="lesson-name" :style="{ '--title-length': currentLessonData.name?.length || 1 }">
            <template v-for="(part, index) in lessonNameParts" :key="index">
              <template v-if="index">/<wbr></template>{{ part }}
            </template>
          </h2>
        </div>

        <!-- 当前单词展示区 -->
        <div class="word-display" v-if="progressLoaded && currentWordData">
          <!-- 单词信息区（带滑动动画） -->
          <Transition :name="enableWordSlide ? `word-slide-${slideDirection}` : ''" mode="out-in">
            <div class="word-info-animated" :key="`${currentLessonIdx}-${currentWordIdx}`">
              <h1 class="word-text" :style="getWordStyle(currentWordData.word)">{{ currentWordData.word }}</h1>
              <p class="word-phonetics">{{ getPhonetic(currentWordData) }}</p>
              <div class="word-pos-tag" :style="getPosTagStyle(currentWordData.partSpeech)">
                {{ getPos(currentWordData.partSpeech) }}
              </div>
            </div>
          </Transition>

          <!-- 发音按钮（不参与滑动动画） -->
          <button class="cute-btn btn-primary mt-15" :class="{'disabled-btn': isPlaying}" @click="playSpeech(currentWordData.word)">
            <UiIcon name="sound" /> {{ isPlaying ? '正在发音...' : '点我听发音' }}
          </button>

          <!-- 开启自动显示时，按钮和释义框作为整体滑动 -->
          <Transition :name="`word-slide-${slideDirection}`" :css="autoShowAnswerEnabled && enableWordSlide" mode="out-in">
            <div class="meaning-panel" :key="meaningSlideKey">
              <button type="button" class="auto-answer-switch" role="switch"
                      aria-label="自动显示中文答案"
                      :title="autoShowAnswerEnabled ? '关闭自动显示中文答案' : '开启自动显示中文答案'"
                      :aria-checked="autoShowAnswerEnabled" @click="toggleAutoAnswer">
                <span class="auto-answer-badge">
                  <UiIcon :name="autoShowAnswerEnabled ? 'hide' : 'show'" />
                  {{ autoShowAnswerEnabled ? '隐藏' : '显示' }}
                </span>
              </button>
              <div class="meaning-box" @click="toggleMeaning"
                   :class="{'revealed': isMeaningVisible, 'meaning-box-locked': autoShowAnswerEnabled}">
                <span v-if="!isMeaningVisible" class="mystery-text"><UiIcon name="tap" /> 点击这里，揭开中文秘密！</span>
                <span v-else class="meaning-text">{{ currentWordData.cn }}</span>
              </div>
            </div>
          </Transition>
        </div>
        <div class="word-display empty-display" v-if="progressLoaded && !currentWordData">
          <UiIcon class="empty-icon" name="balloon" />
          <p>太棒啦！这节课没有新单词哦～快去下一关！</p>
        </div>

        <!-- 导航操作栏 -->
        <div class="actions-row">
          <button v-if="!isFirstWordGlobal" type="button" class="cute-btn btn-action" aria-label="上一个" @click="prevWord">
            <UiIcon name="prev" />
          </button>
          <button v-if="!isLastWordGlobal" type="button" class="cute-btn btn-action btn-next" aria-label="下一个" @click="nextWord">
            <UiIcon name="next" />
          </button>
        </div>
      </div>
      
    </main>

    <!-- 课文词汇小跟班 -->
    <section class="list-section" v-if="progressLoaded">
      <h2 class="section-title"><UiIcon name="backpack" /> 本课的单词小伙伴</h2>
      <div class="list-scroll-container" ref="wordListContainer">
        <div class="word-list-box card-shadow" v-for="(item, idx) in validWordList" :key="idx" 
             :class="{'active-word': idx === currentWordIdx}"
             @click="selectWord(idx)">
          <div class="word-list-left">
            <p class="list-word">{{ item.word }}</p>
            <p class="list-phonetics">{{ getPhonetic(item) }}</p>
          </div>
          <button type="button" class="play-icon" :aria-label="'试听 ' + item.word" @click.stop="playSpeech(item.word)">
            <UiIcon name="music" />
          </button>
        </div>
      </div>
    </section>

    <div class="modal-overlay" v-if="showModal" @click.self="showModal = false" @touchmove.stop @touchstart.stop>
      <div class="modal-content card-shadow">
        
        <!-- 一键置顶悬浮按钮 -->
        <button type="button" class="cute-btn btn-secondary fab-top-btn" aria-label="置顶" @click="scrollModalToTop">
          <UiIcon name="up" />
        </button>

        <div class="modal-header">
          <h3><UiIcon name="celebrate" /> 挑选你想学的课程吧 <UiIcon name="celebrate" /></h3>
          <button type="button" class="cute-btn btn-danger close-btn" aria-label="关闭课程列表" @click="showModal = false">
            <UiIcon name="close" />
          </button>
        </div>
        <div class="modal-list">
          <div v-for="(lessonItem, index) in currentData" :key="index" 
               class="modal-item"
               :class="{'active-lesson': index === currentLessonIdx}"
               @click="selectLesson(index)">
             <UiIcon class="level-icon" name="star" />
             <span class="level-name">{{ getLessonLabel(index) }} ({{ lessonItem.words.length }} 词)</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 教材选择浮层 -->
    <div class="modal-overlay" v-if="showTextbookModal" @click.self="showTextbookModal = false" @touchmove.stop @touchstart.stop>
      <div class="modal-content card-shadow">
        
        <!-- 一键置顶悬浮按钮 -->
        <button type="button" class="cute-btn btn-secondary fab-top-btn" aria-label="置顶" @click="scrollModalToTop">
          <UiIcon name="up" />
        </button>

        <div class="modal-header">
          <h3><StatIcon name="books" /> 挑选你想学的教材吧 <StatIcon name="books" /></h3>
          <button type="button" class="cute-btn btn-danger close-btn" aria-label="关闭教材列表" @click="showTextbookModal = false">
            <UiIcon name="close" />
          </button>
        </div>
        <div class="modal-list">
          <div v-for="tb in textbooks" :key="tb.id" 
               class="modal-item"
               :class="{'active-lesson': tb.id === currentTextbookId}"
               @click="selectTextbook(tb.id)">
             <StatIcon class="level-icon" name="book" />
             <span class="level-name">{{ tb.name }} ({{ getCourseSummary(tb.data) }})</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 玩法说明浮层 -->
    <div class="modal-overlay" v-if="showHelpModal" @click.self="showHelpModal = false" @touchmove.stop @touchstart.stop>
      <div class="modal-content card-shadow help-modal">
        <div class="modal-header">
          <h3><UiIcon name="bulb" /> 应用使用说明</h3>
          <button type="button" class="cute-btn btn-danger close-btn" aria-label="关闭使用说明" @click="showHelpModal = false">
            <UiIcon name="close" />
          </button>
        </div>
        <div class="modal-list help-content">
          
          <div class="help-item">
            <h4><UiIcon name="point" /> 快速切换单词</h4>
            <div class="help-visual">
              <div class="demo-card">
                <div class="demo-tap-left">点击<br>上一个</div>
                <div class="demo-tap-right">点击<br>下一个</div>
                <div class="demo-word">单词卡片区</div>
              </div>
            </div>
            <p class="help-desc">在单词卡片的左侧/右侧隐形区域，可快速切换上一个/下一个单词。</p>
          </div>

          <div class="help-item">
            <div class="demo-btn-wrap">
              <div class="stat-box box-yellow demo-static-badge" style="display: inline-flex; justify-content: center; min-width: 130px; transform: rotate(-2deg) !important; padding: 5px 15px;">
                <StatIcon name="book" style="font-size: 20px;" />
                <div style="display: flex; flex-direction: column; text-align: left; margin-left: 6px;">
                  <span style="font-size: 13px; font-weight: 900; color: #3d405b; line-height: 1;">当前教材</span>
                  <span style="font-size: 15px; font-weight: 900; color: #3B415A; line-height: 1.2;">切换...</span>
                </div>
              </div>
            </div>
            <p class="help-desc">想要学习其他教材？点击主页左上角带有 <StatIcon name="book" /> 图标的黄色【当前教材】卡片，即可打开列表，自由切换想学的内容。</p>
          </div>

          <div class="help-item">
            <div class="demo-btn-wrap">
              <span class="lesson-badge demo-static-badge" style="transform: rotate(-3deg) !important;"><UiIcon name="folder" /> 第 X 课</span>
            </div>
            <p class="help-desc">想要挑战其他课程？点击此标签即可打开课程列表，自由选择你要学习的内容。</p>
          </div>

          <div class="help-item">
            <div class="demo-btn-wrap">
              <span class="accent-badge demo-static-badge" :class="{ 'accent-british': isBritish }"><UiIcon name="swap" /> {{ isBritish ? '英式' : '美式' }}</span>
            </div>
            <p class="help-desc">点击卡片顶部中间的按钮，在<strong>美式和英式</strong>之间切换。音标、朗读和听写都会跟着变。</p>
          </div>

          <div class="help-item">
            <div class="demo-btn-wrap">
              <span class="auto-sound-badge demo-static-badge"><UiIcon name="sound" /> 自动发音</span>
            </div>
            <p class="help-desc">开启后，每次切换单词都会自动朗读。</p>
          </div>

          <div class="help-item">
            <div class="demo-btn-wrap">
              <span class="auto-answer-badge"><UiIcon name="show" /> 显示</span>
            </div>
            <p class="help-desc">点中文框右上角的「<UiIcon name="show" /> 显示」，每个单词都会<strong>自动显示答案</strong>。点「<UiIcon name="hide" /> 隐藏」就能关闭，听写时也能随时切换。只想看当前词的答案？点一下虚线框，再点一下或切词就会收起。</p>
          </div>

          <div class="help-item">
            <div class="demo-btn-wrap">
              <button class="cute-btn btn-danger dictation-start demo-static-btn"><StatIcon name="headphones" /> 听写</button>
            </div>
            <p class="help-desc">
              每个单词会<strong>朗读3遍</strong>（每遍间隔2秒）。<br>
              随后中场休息<strong>5秒</strong>后进入下一个单词的循环，适合拿出纸笔一起听写。
            </p>
          </div>

          <div class="help-item">
            <h4><UiIcon name="settings" /> 设置</h4>
            <p class="help-desc">点署名右侧的齿轮，可以换背景、选口音，也能设置是否自动发音、自动显示答案。确认「清除缓存」后会停止听写和播放，学习进度和偏好都会保留。</p>
          </div>

        </div>
      </div>
    </div>

    <SettingsPage v-if="showSettings" v-model:background="background"
                  :accent="accent" :auto-play="autoPlayEnabled" :auto-answer="autoShowAnswerEnabled"
                  :is-dictating="isDictating" :get-cache-info="speechPlayer.getCacheInfo"
                  :clear-cache="clearSpeechCache" :is-playing="isPlaying"
                  @toggle-accent="toggleAccent" @toggle-auto-play="toggleAutoPlay"
                  @toggle-auto-answer="toggleAutoAnswer"
                  @close="showSettings = false" />
  </div>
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
import StatIcon from './StatIcon.vue'
import UiIcon from './UiIcon.vue'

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

// 应用状态
const currentTextbookId = ref('1Ans')
const currentTextbook = computed(() => textbooks.find(t => t.id === currentTextbookId.value) || textbooks[0])
const currentData = computed(() => currentTextbook.value.data)

const currentLessonIdx = ref(0)
const currentWordIdx = ref(0)
const showMeaning = ref(false)
const showModal = ref(false)
const showTextbookModal = ref(false)
const showHelpModal = ref(false)
const showSettings = ref(false)
const background = useBackground()
const isDictating = ref(false)
const autoPlayEnabled = ref(false)
const autoShowAnswerEnabled = ref(false)
const accent = ref(normalizeAccent())
const isBritish = computed(() => accent.value === 'uk')
const accentLabel = computed(() => isBritish.value ? '当前为英式发音，切换到美式' : '当前为美式发音，切换到英式')
const getPhonetic = item => isBritish.value ? getBritishPhonetic(item) : item.phoneticSymbol
let dictationTimer = null
let isReadyForAutoPlay = false

// Toast 通知系统
const toast = ref(null)
let toastTimer = null

const clearToast = () => {
  clearTimeout(toastTimer)
  toast.value = null
}

const showToast = (icon, message, duration = 1800) => {
  clearTimeout(toastTimer)
  toast.value = { icon, message }
  toastTimer = setTimeout(clearToast, duration)
}

// 烟花粒子效果
const particles = ref([])
let particleId = 0

const createFirework = (event) => {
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

// 单词切换滑动方向
const slideDirection = ref('next')
const meaningSlideKey = ref(0)
const enableWordSlide = ref(false) // 切词时启用，恢复进度或跳转课时时禁用
const progressLoaded = ref(false) // 首屏先恢复进度，再渲染单词区，避免闪出默认首词

onUnmounted(() => {
  clearToast()
  stopDictation()
})

const loadProgress = () => {
  enableWordSlide.value = false
  const tbId = currentTextbookId.value
  const savedLesson = readPreference(`${tbId}_progress_lesson`)
  const savedWord = readPreference(`${tbId}_progress_word`)
  
  if (savedLesson !== null) {
    currentLessonIdx.value = parseInt(savedLesson, 10)
  } else {
    currentLessonIdx.value = 0
  }
  
  if (savedWord !== null) {
    currentWordIdx.value = parseInt(savedWord, 10)
  } else {
    currentWordIdx.value = 0
  }

  // bounds check
  if (currentLessonIdx.value >= currentData.value.length) {
    currentLessonIdx.value = 0
  }
  if (currentData.value[currentLessonIdx.value]) {
    currentWordIdx.value = Math.min(currentWordIdx.value, Math.max(currentData.value[currentLessonIdx.value].words.length - 1, 0))
  }
}

// 从 LocalStorage 加载数据
onMounted(async () => {
  progressLoaded.value = false
  const savedTb = readPreference('current_textbook')
  if (savedTb && textbooks.find(t => t.id === savedTb)) {
    currentTextbookId.value = savedTb
  }

  const savedAutoPlay = readPreference('auto_play_enabled')
  autoShowAnswerEnabled.value = readPreference('auto_show_answer_enabled') === 'true'
  const savedHelpShown = readPreference('help_shown')
  accent.value = normalizeAccent(readPreference('pronunciation_accent'))

  loadProgress()
  progressLoaded.value = true
  
  if (savedAutoPlay !== null) {
    autoPlayEnabled.value = savedAutoPlay === 'true'
  }
  if (!savedHelpShown) {
    showHelpModal.value = true
  }

  await nextTick()
  isReadyForAutoPlay = true
})

watch(currentTextbookId, (newId) => {
  savePreference('current_textbook', newId)
  progressLoaded.value = false
  loadProgress()
  progressLoaded.value = true
  showMeaning.value = false
  if (isDictating.value) toggleDictation()
})

// 监听进度变化并保存 LocalStorage
watch([currentLessonIdx, currentWordIdx], () => {
  const tbId = currentTextbookId.value
  savePreference(`${tbId}_progress_lesson`, currentLessonIdx.value)
  savePreference(`${tbId}_progress_word`, currentWordIdx.value)
  showMeaning.value = false // 手动揭开的答案只对当前词有效
  // 只在开启自动显示且实际切词时更换节点，点击开关本身保留焦点。
  if (enableWordSlide.value && autoShowAnswerEnabled.value) meaningSlideKey.value++
})

watch(autoPlayEnabled, (enabled) => {
  savePreference('auto_play_enabled', enabled)
})

watch(showHelpModal, (visible) => {
  if (!visible) {
    savePreference('help_shown', 'true')
  }
})

// 切换单词时滚动词表，确保当前选中项在列表容器内可见（不影响页面滚动）
const wordListContainer = ref(null)
watch(currentWordIdx, async () => {
  await nextTick()
  const container = wordListContainer.value
  if (!container) return
  const activeEl = container.querySelector('.active-word')
  if (!activeEl) return

  const containerRect = container.getBoundingClientRect()
  const activeRect = activeEl.getBoundingClientRect()

  // 元素在容器可视区域上方
  if (activeRect.top < containerRect.top) {
    container.scrollTop += activeRect.top - containerRect.top - 10
  }
  // 元素在容器可视区域下方
  else if (activeRect.bottom > containerRect.bottom) {
    container.scrollTop += activeRect.bottom - containerRect.bottom + 10
  }
})

watch([currentLessonIdx, currentWordIdx], async () => {
  if (!isReadyForAutoPlay || isDictating.value || !autoPlayEnabled.value) return

  await nextTick()
  const currentWordText = currentWordData.value?.word
  if (!currentWordText) return

  await playSpeech(currentWordText, true)
})

// 附录仅在统计课数时排除，切词、听写和进度仍按完整数组的下标处理。
const isAppendix = lesson => lesson.unit === '附录'
const countCourses = data => data.filter(lesson => !isAppendix(lesson)).length
const getCourseSummary = data => {
  const count = countCourses(data)
  return `${count} 单元${count < data.length ? ' + 附录' : ''}`
}
const totalCourses = computed(() => countCourses(currentData.value))
const totalWords = computed(() => currentData.value.reduce((acc, curr) => acc + curr.words.length, 0))

// 课时与单词数据
const currentLessonData = computed(() => currentData.value[currentLessonIdx.value] || { name: '', words: [] })
const lessonBadge = computed(() => {
  const lesson = currentLessonData.value
  return isAppendix(lesson) ? lesson.unit : `第 ${lesson.lesson || lesson.unit} 课`
})
const lessonNameParts = computed(() => (currentLessonData.value.name || '闯关进行中...').split('/'))
const validWordList = computed(() => currentLessonData.value.words)
const currentWordData = computed(() => validWordList.value[currentWordIdx.value] || null)
const currentLessonProgressStr = computed(() => {
  const total = validWordList.value.length
  const read = total > 0 ? Math.min(currentWordIdx.value + 1, total) : 0
  return `${read}/${total}`
})

// 全局边界检测：是否为整本教材的第一个/最后一个单词
const isFirstWordGlobal = computed(() => currentLessonIdx.value === 0 && currentWordIdx.value === 0)
const isLastWordGlobal = computed(() => {
  const lastLessonIdx = currentData.value.length - 1
  if (currentLessonIdx.value < lastLessonIdx) return false
  const lastWordIdx = currentData.value[lastLessonIdx]?.words.length - 1
  return currentWordIdx.value >= lastWordIdx
})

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
const getPos = (p) => {
  if (!p) return ''
  return posMap[p] ? `${p} （${posMap[p]}）` : p
}

const getPosTagStyle = (p) => {
  const label = getPos(p)
  const len = label.length

  if (len >= 22) {
    return {
      fontSize: '11px',
      padding: '7px 12px',
      maxWidth: '100%'
    }
  }

  if (len >= 16) {
    return {
      fontSize: '12px',
      padding: '7px 14px',
      maxWidth: '100%'
    }
  }

  return {
    maxWidth: '100%'
  }
}

// 动态计算单词的适应性字体大小
const getWordStyle = Object.freeze((word) => {
  const len = word?.length || 1
  const size = len <= 8 ? 55 : len <= 15 ? 40 : len <= 20 ? 30 : 24
  return { '--word-size': `${size}px`, '--word-length': len }
})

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

// 获取课时显示名称（unit 或 lesson）
const getLessonLabel = (lessonIdx) => {
  const lesson = currentData.value[lessonIdx]
  if (!lesson) return ''
  if (isAppendix(lesson)) return `${lesson.unit} ${lesson.name}`
  const type = currentTextbook.value.type === 'primary' ? 'Unit' : 'Lesson'
  const num = lesson.lesson || lesson.unit
  return `${type} ${num}`
}

const executeNext = () => {
  enableWordSlide.value = true
  slideDirection.value = 'next'
  if (currentWordIdx.value < validWordList.value.length - 1) {
    currentWordIdx.value++
  } else if (currentLessonIdx.value < currentData.value.length - 1) {
    currentLessonIdx.value++
    currentWordIdx.value = 0
    // 跨课时切换时显示 toast
    showToast('folder', getLessonLabel(currentLessonIdx.value))
  }
}

const executePrev = () => {
  enableWordSlide.value = true
  slideDirection.value = 'prev'
  if (currentWordIdx.value > 0) {
    currentWordIdx.value--
  } else if (currentLessonIdx.value > 0) {
    currentLessonIdx.value--
    const prevWordsLength = currentData.value[currentLessonIdx.value].words.length
    currentWordIdx.value = prevWordsLength > 0 ? prevWordsLength - 1 : 0
    // 跨课时切换时显示 toast
    showToast('folder', getLessonLabel(currentLessonIdx.value))
  }
}

const nextWord = () => {
  if (isDictating.value) toggleDictation()
  if (isLastWordGlobal.value) {
    showToast('celebrate', '已经是最后一个单词啦！')
    return
  }
  executeNext()
}
const prevWord = () => {
  if (isDictating.value) toggleDictation()
  if (isFirstWordGlobal.value) {
    showToast('book', '已经是第一个单词啦！')
    return
  }
  executePrev()
}
const selectWord = (idx) => {
  if (isDictating.value) toggleDictation()
  enableWordSlide.value = true
  slideDirection.value = idx > currentWordIdx.value ? 'next' : 'prev'
  currentWordIdx.value = idx
}

// 卡片热区点击（带烟花反馈）
const tapPrev = (e) => {
  createFirework(e)
  prevWord()
}
const tapNext = (e) => {
  createFirework(e)
  nextWord()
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

const selectLesson = (idx) => {
  clearToast()
  enableWordSlide.value = false
  currentLessonIdx.value = idx
  currentWordIdx.value = 0
  showModal.value = false
  if (isDictating.value) toggleDictation() // 切换章节打断听写
}

const restartLesson = () => {
  enableWordSlide.value = false
  currentWordIdx.value = 0
}

const openModal = async () => {
  showModal.value = true
  await nextTick()
  const activeEl = document.querySelector('.active-lesson')
  if (activeEl) {
    // 直接定位到当前选中的课程，取消平滑滚动动画
    activeEl.scrollIntoView({ behavior: 'auto', block: 'center' })
  }
}

const scrollModalToTop = () => {
  const modalListEl = document.querySelector('.modal-list')
  if (modalListEl) {
    modalListEl.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

const selectTextbook = (id) => {
  clearToast()
  currentTextbookId.value = id
  showTextbookModal.value = false
}

// 任意弹窗打开时锁定 body 滚动，防止触摸事件穿透到主视图
const anyModalOpen = computed(() => showModal.value || showTextbookModal.value || showHelpModal.value || showSettings.value)
watch(anyModalOpen, (open) => {
  document.body.style.overflow = open ? 'hidden' : ''
  document.documentElement.style.overflow = open ? 'hidden' : ''
})

</script>



<style>
html, body {
  margin: 0;
  padding: 0;
  font-family: 'Microsoft YaHei', sans-serif;
  color: #2c3e50; 
  -webkit-tap-highlight-color: transparent;
}

* { box-sizing: border-box; }

.kid-app {
  max-width: 600px;
  margin: 0 auto;
  padding: 32px 20px 20px;
  display: flex;
  flex-direction: column;
  gap: 15px;
  position: relative;
}

/* === 作者信息标签 === */
.author-info {
  position: absolute;
  top: 0;
  right: 4px;
  display: flex;
  align-items: center;
  z-index: 10;
}
.author-text, .settings-btn span {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 22px;
  background-color: #fff;
  color: #3d405b;
  border-radius: 6px;
  line-height: 1;
  border: 2px solid #3d405b;
  box-shadow: 1px 1px 0 #3d405b;
}
.author-text {
  gap: 4px;
  padding: 0 6px;
  font-size: 12px;
  font-weight: 900;
}
/* 可见齿轮与署名等高，透明点击区只扩展到顶栏边缘。 */
.settings-btn {
  display: grid;
  place-items: center;
  width: 44px;
  height: 32px;
  border: 0;
  padding: 0 16px 0 6px;
  background: transparent;
  cursor: pointer;
}
.settings-btn span {
  font-size: 14px;
  width: 22px;
  transition: all 0.1s ease;
}
.settings-btn:active span {
  transform: translateY(1px);
  box-shadow: none;
}


/* 儿童流行风格：粗黑边框、坚实投影 (Neo-brutalism) */
.card-shadow {
  background-color: #ffffff;
  border: 4px solid #3d405b;
  border-radius: 20px;
  box-shadow: 0 6px 0 #3d405b;
}

/* === 顶部四宫格 === */
.stats-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 15px;
}
.stat-box {
  position: relative;
  border: 4px solid #3d405b;
  border-radius: 16px;
  box-shadow: 0 4px 0 #3d405b;
  padding: 10px 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  text-align: center;
}
.box-yellow { background-color: #fff3bf; }
.box-pink { background-color: #FFD6A7; }
.box-blue { background-color: #A2F4FD; }
.box-green { background-color: #d6f8ed; }

.stat-icon { font-size: 34px; }
.stat-content { display: flex; flex-direction: column; align-items: center; white-space: nowrap; }
.stat-label { font-size: 13px; color: #3d405b; font-weight: 900; }
.stat-value { font-size: 17px; font-weight: 900; color: #3B415A }

/* 给左上角的帮助按钮留出空隙 */
@media (max-width: 419px) {
  .stats-grid .box-yellow { padding-left: 20px; }
  .box-yellow > .stat-icon { transform: translateY(4px); }
}
@media (max-width: 389px) {
  .stats-grid .stat-box { min-height: 67px; padding-inline: 4px; gap: 4px; }
  .stats-grid .box-yellow { padding-left: 16px; }
  .stat-icon { font-size: clamp(24px, 8vw, 30px); }
  .stat-value { font-size: clamp(14px, 4.4vw, 17px); }
}


/* === 中间发音与学习区 === */
.learning-section {
  display: flex;
  flex-direction: column;
  gap: 28px;
}
/* 所有的按钮使用类似糖果的质感 */
.cute-btn {
  font-family: inherit;
  border: 4px solid #3d405b;
  border-radius: 16px;
  font-weight: 900;
  font-size: 16px;
  padding: 12px 16px;
  cursor: pointer;
  transition: all 0.1s ease;
  flex: 1;
  text-align: center;
}
.cute-btn:active {
  transform: translateY(5px);
  box-shadow: 0 0 0 #3d405b !important;
}
.btn-primary {
  background-color: #74b9ff; color: #fff; text-shadow: 1px 1px 0px #0984e3;
  box-shadow: 0 5px 0 #3d405b; 
}
.btn-secondary {
  background-color: #a8e6cf; color: #3d405b;
  box-shadow: 0 5px 0 #3d405b;
}
.btn-danger {
  background-color: #ff7675; color: #fff; text-shadow: 1px 1px 0px #d63031;
  box-shadow: 0 5px 0 #3d405b;
}
.btn-danger-active {
  background-color: #d63031;
  box-shadow: 0 0px 0 #3d405b !important;
  transform: translateY(5px);
}
.dictation-start {
  background-color: #ffdfd3;
  color: #303450;
  text-shadow: none;
}
.dictation-btn {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: center;
  height: 100%;
}
.dictation-btn.btn-danger-active { padding-inline: 8px; white-space: nowrap; }
.dictation-btn.btn-danger-active svg { font-size: 20px; }
.btn-action {
  display: grid;
  place-items: center;
  padding-block: 7px;
  background-color: #a29bfe;
  box-shadow: 0 5px 0 #3d405b;
}
.btn-action svg { width: 48px; height: 32px; }
.disabled-btn {
  background-color: #b2bec3 !important;
  box-shadow: 0 5px 0 #636e72 !important;
  color: #fff !important;
  cursor: not-allowed;
  border-color: #636e72 !important;
}
.disabled-btn:active {
  transform: none !important;
  box-shadow: 0 5px 0 #636e72 !important;
}

/* 主展示卡片 */
.main-card {
  margin-top: 15px;
  padding: 30px 20px 20px 20px;
  text-align: center;
  position: relative;
}
.lesson-controls {
  position: absolute;
  top: -15px; left: -10px; right: -10px;
  z-index: 12;
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(72px, 22vw, 116px) minmax(0, 1fr);
  gap: clamp(10px, 4vw, 18px);
  pointer-events: none;
}
.lesson-controls > * { pointer-events: auto; }
@media (max-width: 359px) {
  .lesson-controls .lesson-badge svg, .lesson-controls .auto-sound-badge svg { display: none; }
}
.lesson-badge, .accent-badge, .auto-sound-badge {
  font: 900 clamp(14px, 4.15vw, 18px)/1.3 'Microsoft YaHei', sans-serif;
  white-space: nowrap;
  border: 4px solid #3d405b;
  border-radius: 8px;
  padding: 5px 2px;
  min-height: 44px;
  width: 100%;
  max-width: 154px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  cursor: pointer;
  transition: all 0.1s ease;
}
.lesson-badge {
  background-color: #ffeaa7; color: #d35400;
  transform: rotate(-5deg);
  box-shadow: 3px 3px 0 #3d405b;
}
.clickable-badge {
  cursor: pointer;
  transition: all 0.1s ease;
}
.clickable-badge:active {
  transform: rotate(-5deg) translateY(3px);
  box-shadow: 1px 1px 0 #3d405b;
}
.accent-badge {
  background-color: #96F7E4;
  color: #3d405b;
  box-shadow: 0 4px 0 #3d405b;
}
.lesson-badge svg, .accent-badge svg, .auto-sound-badge svg, .auto-answer-badge svg,
.btn-primary svg, .mystery-text svg, .level-icon, .toast-notification svg { font-size: 1.15em; }
.accent-british { background-color: #FFD6A7; }
.accent-badge:active {
  transform: translateY(4px);
  box-shadow: none;
}
.auto-sound-badge, .auto-answer-badge {
  justify-self: end;
  background-color: #74b9ff;
  color: #fff;
  text-shadow: 1px 1px 0px #0984e3;
  transform: rotate(5deg);
  box-shadow: -3px 3px 0 #3d405b;
}
.auto-sound-badge:active,
.auto-answer-switch[aria-checked="true"] .auto-answer-badge {
  transform: rotate(5deg) translateY(3px);
  box-shadow: -1px 1px 0 #3d405b;
}
.auto-sound-badge-active,
.auto-answer-switch[aria-checked="true"] .auto-answer-badge {
  background-color: #0984e3;
  text-shadow: 1px 1px 0px #0652a3;
}
.lesson-name {
  margin: 0; font-size: 24px; line-height: 1.6; color: #2d3436;
  /* 按标题可用宽度和英文平均字宽估算字号，过长时保留可读字号并换行。 */
  font-size: clamp(19px, 180cqi / var(--title-length), 24px);
  text-decoration: underline; text-decoration-color: #a29bfe; text-decoration-thickness: 6px;
  text-decoration-skip-ink: none; text-underline-offset: 0.3em;
  text-wrap: balance; overflow-wrap: anywhere;
}

.word-display {
  container-type: inline-size;
  margin-top: 25px;
  position: relative;
  display: flex; flex-direction: column; align-items: center;
}
.word-text {
  /* 保留原有字号上限，按卡片可用宽度和平均字符宽度缩放长词 */
  font-size: var(--word-size);
  font-size: min(var(--word-size), max(18px, 160cqi / var(--word-length)));
  font-weight: 900; color: #3d405b;
  margin: 0; text-shadow: 3px 3px 0px #fdcb6e;
  overflow-wrap: anywhere; max-width: 100%;
  min-height: 75px; display: flex; align-items: center; justify-content: center;
}
.word-phonetics {
  font-size: 22px; color: #636e72; font-weight: bold; margin: 5px 0 15px;
  font-size: min(22px, 9cqi);
  line-height: 26px; max-width: 100%; overflow-wrap: anywhere;
}
.word-pos-tag {
  background-color: #A2F4FD; color: #00b894;
  padding: 6px 16px; border-radius: 12px; font-weight: 900;
  border: 3px solid #00b894; font-size: 14px;
  color: #005F89;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: fit-content;
  max-width: 100%;
  line-height: 1.35;
  text-align: center;
  white-space: normal;
  word-break: break-word;
}
.mt-15 {
  display: flex; align-items: center; justify-content: center; gap: 6px;
  margin-top: 25px; width: 80%; font-size: 18px; position: relative; z-index: 10;
}

.meaning-panel {
  width: 100%;
  display: flex; flex-direction: column;
  z-index: 10;
  pointer-events: none; /* 按钮旁的留白仍可触发两侧切词热区 */
}
.auto-answer-switch, .meaning-box { pointer-events: auto; }

/* 小徽章搭在答案框右上沿，透明点击区保留 44px 高度。 */
.auto-answer-switch {
  position: relative;
  z-index: 11;
  align-self: flex-end;
  margin: 12px -5px -24px 0;
  min-height: 44px;
  display: grid; place-items: center;
  padding: 0; border: 0;
  background: transparent;
  cursor: pointer;
}
.auto-answer-switch:focus-visible { outline: 3px solid #0984e3; outline-offset: 3px; }
.auto-answer-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  font: 900 15px/1.3 'Microsoft YaHei', sans-serif;
  border: 3px solid #3d405b;
  border-radius: 8px;
  transition: all 0.1s ease;
}
.auto-answer-switch:active .auto-answer-badge {
  transform: rotate(5deg) translateY(4px) scale(0.95);
  box-shadow: none;
}

/* 捉迷藏翻转区 */
.meaning-box {
  background-color: #dfe6e9; border: 4px dashed #b2bec3;
  border-radius: 16px; width: 100%; padding: 25px 10px 5px;
  min-height: 101px;
  cursor: pointer; position: relative; z-index: 10; /* 高层级盖住两侧隐形区 */
  display: flex; align-items: center; justify-content: center;
  transition: all 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}
.meaning-box:active { transform: scale(0.95); }
.meaning-box.revealed {
  background-color: #fffbdf; border: 4px solid #f39c12;
  box-shadow: 0 4px 0px #f39c12;
}
.meaning-box-locked {
  cursor: default;
}
.meaning-box-locked:active {
  transform: none;
}
.mystery-text { font-weight: 900; color: #636e72; font-size: min(16px, 6.5cqi); }
.meaning-text {
  font-size: 26px; font-size: min(26px, 8cqi); line-height: 1.2;
  font-weight: 900; color: #d35400; overflow-wrap: anywhere;
}

.empty-display { padding: 40px 0; }
.empty-icon { font-size: 60px; margin-bottom: 20px;}

.actions-row {
  margin-top: 25px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 15px;
  position: relative;
  z-index: 10;
}
.btn-next { grid-column: 2; }

/* 两侧点击切换热区 */
.tap-zone {
  position: absolute;
  top: 0; bottom: 0;
  width: 25%;
  z-index: 5;
  cursor: pointer;
}
.tap-left { left: 0; }
.tap-right { right: 0; }

/* 烟花粒子 */
.firework-particle {
  position: absolute;
  width: var(--size);
  height: var(--size);
  background: var(--color);
  border-radius: 50%;
  pointer-events: none;
  z-index: 100;
  animation: firework-burst 0.5s ease-out forwards;
}
@keyframes firework-burst {
  0% {
    transform: translate(-50%, -50%) scale(1);
    opacity: 1;
  }
  60% {
    opacity: 0.8;
  }
  100% {
    transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(0);
    opacity: 0;
  }
}

/* 单词信息动画容器 */
.word-info-animated {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
}

/* 单词切换滑动过渡 */
.word-slide-next-enter-active,
.word-slide-next-leave-active,
.word-slide-prev-enter-active,
.word-slide-prev-leave-active {
  transition: all 0.18s ease-out;
}
.word-slide-next-enter-from {
  opacity: 0; transform: translateX(30px);
}
.word-slide-next-leave-to {
  opacity: 0; transform: translateX(-30px);
}
.word-slide-prev-enter-from {
  opacity: 0; transform: translateX(-30px);
}
.word-slide-prev-leave-to {
  opacity: 0; transform: translateX(30px);
}

/* === 词表大集合 === */
.section-title {
  font-size: 22px; font-weight: 900; color: #3d405b; margin-bottom: 20px;
  text-shadow: 2px 2px 0px #fff;
}
.list-scroll-container {
  max-height: 350px;
  overflow-y: auto;
  padding-right: 5px;
  /* 平滑的滚动条 */
  scrollbar-width: thin;
  scrollbar-color: #b2bec3 transparent;
}
.list-scroll-container::-webkit-scrollbar { width: 6px; }
.list-scroll-container::-webkit-scrollbar-thumb { background: #b2bec3; border-radius: 4px; }

.word-list-box {
  display: flex; justify-content: space-between; align-items: center;
  padding: 15px 20px; margin-bottom: 15px;
  cursor: pointer; transition: transform 0.1s;
}
.word-list-box:active { transform: scale(0.98); }
.active-word {
  background-color: #ffeaa7; border-color: #3d405b; box-shadow: 0 4px 0 #3d405b;
}
.list-word { font-weight: 900; font-size: 22px; color: #2d3436; margin: 0 0 5px; }
.word-list-left { min-width: 0; overflow-wrap: anywhere; }
.list-phonetics { color: #636e72; font-size: 15px; font-weight: bold; margin: 0; }
.play-icon {
  display: grid; place-items: center; flex: none;
  width: 44px; height: 44px; padding: 0; border: 0;
  background: none; cursor: pointer; font-size: 32px;
  filter: drop-shadow(2px 2px 0px rgba(0,0,0,0.2)); transition: 0.1s;
}
.play-icon:active { transform: scale(0.8); }

/* === 选课巨星登场 === */
.modal-overlay {
  position: fixed; inset: 0; background: rgba(61, 64, 91, 0.7);
  display: flex; justify-content: center; align-items: center; z-index: 999;
  backdrop-filter: blur(4px);
  /* 阻止触摸事件穿透到底层 */
  touch-action: none;
  overscroll-behavior: contain;
}
.modal-content {
  width: 90%; max-width: 450px; max-height: 80vh;
  display: flex; flex-direction: column; overflow: hidden;
  position: relative; /* 为内部的绝对定位按钮提供参考 */
}
/* 悬浮置顶按钮 */
.fab-top-btn {
  position: absolute;
  bottom: 25px;
  right: 20px;
  width: 50px;
  height: 50px;
  color: #3d405b;
  border-radius: 50%;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 30px;
  line-height: 30px;
  z-index: 50;
}
.modal-header {
  display: flex; justify-content: space-between; align-items: center;
  padding: 20px; border-bottom: 4px solid #3d405b;
  background: #81ecec;
}
.modal-header h2, .modal-header h3, .section-title, .help-item h4 {
  display: flex; align-items: center; gap: 6px;
}
.modal-header h3 { margin: 0; font-weight: 900; color: #3d405b; font-size: 18px; }
.close-btn {
  display: grid; place-items: center; flex: none; min-height: 44px;
  padding: 5px 15px; font-size: 22px; margin-left: 10px;
}
@media (max-width: 374px) {
  .modal-header { padding-inline: 10px; }
  .modal-header h3 { font-size: min(16px, 4.8vw); }
}

.modal-list {
  padding: 20px; overflow-y: auto; background: #fff;
  /* 允许弹窗内部正常滚动，同时阻止滚动穿透 */
  touch-action: pan-y;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
}
.modal-item {
  padding: 15px; border: 4px solid #dfe6e9; border-radius: 16px;
  margin-bottom: 12px; font-weight: 900; font-size: 18px;
  display: flex; align-items: center; gap: 10px;
  cursor: pointer; color: #2d3436;
}
.modal-item:active { transform: scale(0.98); }
.active-lesson {
  border-color: #3d405b; background-color: #74b9ff; color: #fff;
  box-shadow: 0 4px 0 #3d405b;
}

/* === 帮助说明按钮与浮层 === */
.help-btn {
  position: absolute;
  top: -12px;
  left: -12px;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  z-index: 50;
  background-color: #74b9ff;
  color: #3d405b;
  box-shadow: 2px 2px 0 #3d405b;
  border-width: 3px;
}
.help-btn:active {
  transform: translateY(2px) !important;
  box-shadow: 0 0 0 #3d405b !important;
}

.help-modal { max-width: 500px; }
.help-content { 
  padding: 20px; 
  display: flex; 
  flex-direction: column; 
  gap: 15px; 
  text-align: left; 
  background: #fff;
  overflow-y: auto;
}
.help-item {
  border: 4px solid #dfe6e9;
  border-radius: 12px;
  padding: 15px;
  background-color: #f8fcfd;
}
.help-item h4 { 
  margin: 0 0 10px 0; 
  color: #3d405b; 
  font-size: 18px; 
}
.help-desc { 
  margin: 0; 
  color: #2d3436; 
  font-size: 15px; 
  line-height: 1.6; 
  font-weight: bold; 
}

.help-visual {
  margin-bottom: 10px;
}
.demo-card { 
  border: 4px solid #3d405b; 
  border-radius: 12px; 
  height: 80px; 
  display: flex; 
  position: relative; 
  background: #ffffff; 
  justify-content: center; 
  align-items: center;
  overflow: hidden;
}
.demo-tap-left, .demo-tap-right {
  position: absolute; 
  top: 0; 
  bottom: 0; 
  width: 30%; 
  background: rgba(255, 118, 117, 0.15); 
  display: flex; 
  align-items: center; 
  justify-content: center; 
  font-size: 13px; 
  font-weight: 900; 
  text-align: center; 
  color: #d63031;
}
.demo-tap-left { 
  left: 0; 
  border-right: 4px dashed #ff7675; 
}
.demo-tap-right { 
  right: 0; 
  border-left: 4px dashed #ff7675; 
}
.demo-word { 
  font-weight: 900; 
  color: #b2bec3; 
  font-size: 16px; 
}

.demo-btn-wrap {
  margin-bottom: 12px;
  margin-top: 5px;
  margin-left: 5px;
}
.demo-static-badge {
  position: relative !important;
  top: 0 !important;
  right: 0 !important;
  left: 0 !important;
  width: auto;
  padding-inline: 15px;
  pointer-events: none;
}
.demo-static-btn {
  display: inline-block !important;
  flex: none !important;
  width: auto !important;
  padding: 8px 25px !important;
  pointer-events: none;
  margin: 0;
}

/* === 章节标题包裹层（供 Toast 定位） === */
.lesson-name-wrapper {
  container-type: inline-size;
  margin: 22px -12px 0; /* 借用卡片两侧的内边距，距内框各留 8px */
  pointer-events: none;
  position: relative;
  z-index: 20;
}

/* === Toast 通知弹窗 === */
.toast-notification {
  display: flex;
  align-items: center;
  gap: 6px;
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background-color: #3d405b;
  color: #fff;
  font-weight: 900;
  font-size: 16px;
  padding: 12px clamp(12px, 8cqi, 28px);
  border-radius: 14px;
  border: 4px solid #2d3436;
  box-shadow: 0 6px 0 #2d3436;
  z-index: 9999;
  white-space: nowrap;
  text-align: center;
  pointer-events: none;
}

.lesson-toast {
  background-color: #d6f8ed;
  color: #3d405b;
  border: 3px solid currentColor;
  box-shadow: 0 3px 0 currentColor;
  padding: 7px 16px;
  font-size: 18px;
  line-height: 1.25;
}
.lesson-toast svg { font-size: 1.25em; }

/* 提示退出后才恢复标题，始终保留标题（含多行）的占位。 */
.toast-notification + .lesson-name {
  opacity: 0;
  transition: none;
}
@media (prefers-reduced-motion: no-preference) {
  .lesson-name { transition: opacity 0.14s ease-out; }
  .toast-pop-enter-active {
    animation: toast-in 0.24s cubic-bezier(0.2, 0.9, 0.35, 1.4);
  }
  .toast-pop-leave-active {
    animation: toast-out 0.13s ease-in forwards;
  }
  @keyframes toast-in {
    from { opacity: 0; transform: translate(-50%, -50%) scale(0.82); }
  }
  @keyframes toast-out {
    to { opacity: 0; transform: translate(-50%, -50%) scale(0.94); }
  }
}
</style>
