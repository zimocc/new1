// 浏览器禁用本地存储或空间不足时，本次学习仍可继续。
export function readPreference(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function savePreference(key, value) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // 只保留页面内的状态。
  }
}
