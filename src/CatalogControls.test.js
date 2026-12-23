import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

test('offre filtri distinti e anteprima con accordi', async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, optimizeDeps: { noDiscovery: true }, appType: 'custom' })
  try {
    const { default: Controls } = await server.ssrLoadModule('/src/CatalogControls.jsx')
    const { default: Preview } = await server.ssrLoadModule('/src/SongPreview.jsx')
    const props = { search: '', type: 'all', letter: '', sort: 'title', counts: { all: 2, chords: 1, text: 1, unused: 1 }, letters: new Set(['A']) }
    const publicHtml = renderToStaticMarkup(createElement(Controls, props))
    const managementHtml = renderToStaticMarkup(createElement(Controls, { ...props, management: true }))
    assert.match(publicHtml, /Tutti \(2\)/)
    assert.doesNotMatch(publicHtml, /Mai usati/)
    assert.match(managementHtml, /Mai usati \(1\)/)
    assert.match(managementHtml, /disabled=""[^>]*>B<\/button>/)
    const content = [{ tipo: 'strofa', righe: [[{ tipo: 'accordo', valore: 'DO' }, { tipo: 'testo', valore: 'Canto' }]] }]
    const html = renderToStaticMarkup(createElement(Preview, { song: { titolo: 'Prova', contenuto: [], canti_con_accordi: { contenuto: content } } }))
    assert.match(html, /<dialog/)
    assert.match(html, /DO/)
    assert.match(html, /Canto/)
  } finally {
    await server.close()
  }
})
