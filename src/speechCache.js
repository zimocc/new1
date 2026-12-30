// 一些 WebView 会一直阻塞 IndexedDB，不能让播放等着数据库恢复。
function read(request) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(fail, 1000)
    function fail() {
      clearTimeout(timer)
      request.onsuccess = () => request.result?.close?.()
      reject()
    }
    request.onerror = request.onblocked = fail
    request.onsuccess = () => {
      clearTimeout(timer)
      resolve(request.result)
    }
  })
}

export function openSpeechCache() {
  try {
    if (!globalThis.indexedDB || !globalThis.Blob || !globalThis.fetch || !globalThis.AbortController ||
        !globalThis.URL?.createObjectURL || !URL.revokeObjectURL) return null

    const request = indexedDB.open('speech-cache', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('audio')
    return read(request).then(db => {
      db.onversionchange = () => db.close()
      const store = mode => db.transaction('audio', mode).objectStore('audio')
      return {
        get: key => read(store('readonly').get(key)),
        // 在播放结束前排入写事务，紧接着重听时的读事务将等它提交。
        update(key, blob) {
          try {
            const writer = store('readwrite')
            const write = blob ? writer.put(blob, key) : writer.delete(key)
            write.onerror = event => event.preventDefault()
          } catch {
            // 存储受限、不支持持久化 Blob 等情况不影响播放。
          }
        },
      }
    }).catch(() => null)
  } catch {
    return null
  }
}
