import { computed, ref } from 'vue'
import { readPreference, savePreference } from './preferences.js'

export const backgrounds = {
  notebook: '蓝格练习本',
  sky: '晴空纸飞机',
  confetti: '奶油彩纸',
  garden: '薄荷花园',
}

const key = 'study_background'

function normalize(value) {
  return typeof value === 'string' && Object.hasOwn(backgrounds, value) ? value : 'sky'
}

export function useBackground(root = document.documentElement) {
  const current = ref(normalize(readPreference(key)))
  root.dataset.background = current.value

  return computed({
    get: () => current.value,
    set(value) {
      current.value = normalize(value)
      root.dataset.background = current.value
      savePreference(key, current.value)
    },
  })
}
