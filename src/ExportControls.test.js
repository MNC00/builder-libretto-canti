import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { createElement, Children, isValidElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

test('offre formati, istruzioni e azioni di esportazione accessibili', async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, optimizeDeps: { noDiscovery: true }, appType: 'custom' })
  try {
    const { default: ExportControls } = await server.ssrLoadModule('/src/ExportControls.jsx')
    const actions = []
    const props = { open: true, format: 'booklet', exporting: false, fontSize: 9, coverFonts: { heading: 'sans', title: 'serif', group: 'mono' }, onFontSize: (value) => actions.push(value), onCoverFont: (key, value) => actions.push(`${key}:${value}`), onToggle: () => actions.push('toggle'), onFormat: (value) => actions.push(value), onExport: (value) => actions.push(value) }
    const element = ExportControls(props)
    const html = renderToStaticMarkup(createElement(ExportControls, props))
    assert.match(html, /aria-expanded="true"/)
    assert.match(html, /<legend[^>]*>Formato<\/legend>/)
    assert.match(html, /fronte-retro lato corto, piega e spilla al centro/)
    assert.match(html, /Dimensione carattere di stampa: 9 pt \(8–13 pt\)/)
    assert.match(html, /Intestazione superiore/)
    assert.match(html, /Titolo principale/)
    assert.match(html, /Piè di copertina/)
    const elements = []
    function collect(node) {
      if (!isValidElement(node)) return
      elements.push(node)
      Children.forEach(node.props.children, collect)
    }
    collect(element)
    elements.find((node) => node.type === 'button' && node.props['aria-expanded']).props.onClick()
    elements.find((node) => node.type === 'input' && node.props.value === 'a4').props.onChange()
    elements.find((node) => node.type === 'input' && node.props.type === 'range').props.onChange({ target: { value: '13' } })
    elements.find((node) => node.type === 'select').props.onChange({ target: { value: 'italic' } })
    elements.find((node) => node.type === 'button' && node.props.children === 'Scarica PDF').props.onClick()
    elements.find((node) => node.type === 'button' && node.props.children === 'Stampa libretto').props.onClick()
    assert.deepEqual(actions, ['toggle', 'a4', 13, 'heading:italic', 'download', 'print'])
    const closed = renderToStaticMarkup(createElement(ExportControls, { ...props, open: false, format: 'a4' }))
    assert.match(closed, /aria-expanded="false"/)
    assert.doesNotMatch(closed, /fronte-retro lato corto/)
  } finally {
    await server.close()
  }
})
