import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { keepScreenAwake, startAutoScroll } from './stageMode.js'

test('rilascia il wake lock e gestisce browser senza supporto', async () => {
  let releases = 0
  const lock = { released: false, release: async () => { releases += 1 } }
  const document = { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} }
  const stop = keepScreenAwake({ wakeLock: { request: async () => lock } }, document)
  await Promise.resolve()
  stop()
  assert.equal(releases, 1)
  keepScreenAwake({}, document)()
  const pending = keepScreenAwake({ wakeLock: { request: async () => lock } }, document)
  pending()
  await Promise.resolve()
  assert.equal(releases, 2)
})

test('scorre alla velocità impostata e cancella il frame', () => {
  let callback
  let cancelled
  let scrolled = 0
  const window = {
    requestAnimationFrame(fn) { callback = fn; return 3 },
    cancelAnimationFrame(id) { cancelled = id },
    scrollBy(x, y) { scrolled += y },
  }
  const stop = startAutoScroll(window, 20)
  callback(0)
  callback(50)
  assert.equal(scrolled, 1)
  stop()
  assert.equal(cancelled, 3)
})

test('lo scorrimento automatico usa il contenitore del libretto', () => {
  let callback
  let distance = 0
  const window = { requestAnimationFrame(fn) { callback = fn; return 1 }, cancelAnimationFrame() {}, scrollBy() { assert.fail('finestra scorsa') } }
  const stop = startAutoScroll(window, 20, { scrollBy(x, y) { distance += y } })
  callback(0)
  callback(50)
  assert.equal(distance, 1)
  stop()
})
