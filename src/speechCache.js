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

// 设置页要等整个事务提交。单个 clear 请求成功后，事务仍可能回滚。
function manageAudio(db, mode, operation) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('audio', mode)
    const result = operation(tx.objectStore('audio'))
    const timer = setTimeout(() => {
      try { tx.abort() } catch { /* 事务可能已结束 */ }
      reject(new Error('发音缓存操作超时'))
    }, 10000)
    tx.onabort = tx.onerror = () => {
      clearTimeout(timer)
      reject(tx.error || new Error('发音缓存操作失败'))
    }
    tx.oncomplete = () => {
      clearTimeout(timer)
      resolve(result)
    }
  })
}

function measureAudio(store) {
  const info = { count: 0, bytes: 0 }
  // 逐条读取 Blob 的大小，不加载音频内容，也不保留全部 Blob。
  const request = store.openCursor()
  request.onsuccess = () => {
    const cursor = request.result
    if (!cursor) return
    info.count++
    if (cursor.value instanceof Blob) info.bytes += cursor.value.size
    cursor.continue()
  }
  return info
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
        info: () => manageAudio(db, 'readonly', measureAudio),
        clear: () => manageAudio(db, 'readwrite', store => { store.clear() }),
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
