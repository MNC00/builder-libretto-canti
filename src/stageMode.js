export function keepScreenAwake(navigatorObject, documentObject) {
  let active = true
  let pending = false
  let lock = null
  const release = (value) => { if (value) void value.release().catch(() => {}) }
  async function acquire() {
    if (!active || pending || documentObject.visibilityState !== 'visible' || !navigatorObject.wakeLock || (lock && !lock.released)) return
    pending = true
    try {
      const acquired = await navigatorObject.wakeLock.request('screen')
      if (active && documentObject.visibilityState === 'visible') lock = acquired
      else release(acquired)
    } catch {
      // Wake lock is optional.
    } finally {
      pending = false
    }
  }
  documentObject.addEventListener('visibilitychange', acquire)
  void acquire()
  return () => {
    active = false
    documentObject.removeEventListener('visibilitychange', acquire)
    release(lock)
  }
}

export function startAutoScroll(windowObject, speed, target = windowObject) {
  let frame
  let previous
  let remaining = 0
  function tick(time) {
    if (previous !== undefined) {
      remaining += Math.min(time - previous, 100) * speed / 1000
      if (remaining >= 1) {
        const distance = Math.floor(remaining)
        remaining -= distance
        target.scrollBy(0, distance)
      }
    }
    previous = time
    frame = windowObject.requestAnimationFrame(tick)
  }
  frame = windowObject.requestAnimationFrame(tick)
  return () => windowObject.cancelAnimationFrame(frame)
}
