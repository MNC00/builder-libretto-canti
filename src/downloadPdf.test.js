import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { createServer } from 'vite'

test('scarica o apre il PDF scelto e segnala errori di generazione', async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, optimizeDeps: { noDiscovery: true }, appType: 'custom' })
  const original = { fetch: globalThis.fetch, document: globalThis.document, timeout: globalThis.setTimeout, create: URL.createObjectURL, revoke: URL.revokeObjectURL }
  let blob
  let clicked = false
  const link = { click: () => { clicked = true }, remove: () => {} }
  try {
    globalThis.fetch = async (url) => {
      const name = url.match(/noto-(?:sans-mono|sans|serif)-latin-(?:400|700)-(?:normal|italic)\.woff/u)?.[0]
      assert.ok(name)
      const family = name.startsWith('noto-sans-mono-') ? 'noto-sans-mono' : name.startsWith('noto-serif-') ? 'noto-serif' : 'noto-sans'
      const bytes = await readFile(new URL(`../node_modules/@fontsource/${family}/files/${name}`, import.meta.url))
      return { ok: true, arrayBuffer: async () => bytes }
    }
    globalThis.document = { createElement: () => link, body: { append: () => {} } }
    globalThis.setTimeout = (callback, delay, ...args) => {
      const timer = original.timeout(callback, delay, ...args)
      if (delay >= 60000) timer.unref()
      return timer
    }
    URL.createObjectURL = (value) => { blob = value; return 'blob:pdf-test' }
    URL.revokeObjectURL = () => {}
    const { downloadPdf, openPdf } = await server.ssrLoadModule('/src/downloadPdf.js')
    const model = { heading: '', title1: 'Titolo', title2: '', group: '', songs: [], index: [] }
    await downloadPdf(model, 'a4', { fontSize: 13, coverFonts: { heading: 'serif', title: 'mono', group: 'italic' } })
    assert.ok(clicked)
    assert.equal(link.download, 'libretto.pdf')
    const target = { closed: false, location: { href: '' } }
    await openPdf(model, 'booklet', target)
    assert.equal(target.location.href, 'blob:pdf-test')
    const loading = getDocument({ data: new Uint8Array(await blob.arrayBuffer()), useSystemFonts: true })
    const pdf = await loading.promise
    assert.equal(pdf.numPages, 2)
    assert.ok((await pdf.getPage(1)).view[2] > 840)
    await loading.destroy()
    await assert.rejects(() => openPdf(model, 'booklet', { closed: true }), /finestra di stampa è stata chiusa/)
    globalThis.fetch = async () => ({ ok: false, status: 503 })
    await assert.rejects(() => downloadPdf(model), /HTTP 503/)
  } finally {
    globalThis.fetch = original.fetch
    globalThis.document = original.document
    globalThis.setTimeout = original.timeout
    URL.createObjectURL = original.create
    URL.revokeObjectURL = original.revoke
    await server.close()
  }
})
