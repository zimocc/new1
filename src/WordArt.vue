<script setup>
import { computed } from 'vue'

const props = defineProps({
  word: String,
  revealed: Boolean,
  playing: Boolean,
})

// 只匹配完整词条。教材中有多种含义的 light、milk 等不配图。
const pictures = import.meta.glob('./assets/word-art/*.svg', {
  eager: true,
  query: '?inline',
  import: 'default',
})
const aliases = new Map([
  ['hi', 'hello'],
  ['sunny', 'sun'],
  ['cloudy', 'cloud'],
  ['rainy', 'rain'],
  ['snowy', 'snow'],
])
const picture = computed(() => {
  if (!props.revealed || !props.word) return null
  const word = props.word.trim().toLowerCase()
  return pictures[`./assets/word-art/${aliases.get(word) ?? word}.svg`]
})
</script>

<template>
  <svg class="word-art" :viewBox="picture ? '0 0 150 98' : '0 0 130 82'" aria-hidden="true">
    <g v-if="picture">
      <path d="M12 61Q18 36 43 38C38 15 72-2 90 22C110 12 135 30 128 50C150 52 149 84 125 86H28C9 86 4 75 12 61" fill="#e5f6ff"/>
      <ellipse cx="76" cy="89" rx="65" ry="4" fill="#d0eaf8"/>
      <image :key="picture" :href="picture" width="150" height="98"/>
      <path d="M19 24v10m-5-5h10m106 3v8m-4-4h8" stroke="#ffb531" stroke-width="3" stroke-linecap="round"/>
      <path d="M123 10l1.8 5.2L130 17l-5.2 1.8L123 24l-1.8-5.2L116 17l5.2-1.8z" fill="#ffcd39"/>
      <circle cx="20" cy="54" r="3" fill="#88c8ff"/>
    </g>
    <g v-else class="wave" :class="{ playing }">
      <rect
        v-for="(height, i) in [18, 38, 55, 30, 55, 38, 18]"
        :key="i" :x="22.5 + i * 13" :y="41 - height / 2" width="7" :height="height" rx="3.5"
        :fill="i >= 2 && i <= 4 ? '#2798f0' : '#84ccff'"
        :style="{ animationDelay: `${-i * 115}ms` }"
      />
    </g>
  </svg>
</template>

<style scoped>
.word-art {
  display: block;
  width: 130px;
  height: 82px;
  max-width: 100%;
  min-height: 0;
  pointer-events: none;
}

@media (prefers-reduced-motion: no-preference) {
  .wave.playing rect {
    transform-origin: center;
    animation: pulse 420ms ease-in-out infinite alternate;
  }
}

@keyframes pulse {
  from { transform: scaleY(.63); }
  to { transform: scaleY(1.18); }
}
</style>
