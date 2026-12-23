import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { createElement, Children, isValidElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

test('offre formati, istruzioni e azioni di esportazione accessibili', async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
  try {
    const { default: ExportControls } = await server.ssrLoadModule('/src/ExportControls.jsx')
    const actions = []
    const props = { open: true, format: 'booklet', exporting: false, onToggle: () => actions.push('toggle'), onFormat: (value) => actions.push(value), onExport: (value) => actions.push(value) }
    const element = ExportControls(props)
    const html = renderToStaticMarkup(createElement(ExportControls, props))
    assert.match(html, /aria-expanded="true"/)
    assert.match(html, /<legend[^>]*>Formato<\/legend>/)
    assert.match(html, /fronte-retro lato corto, piega e spilla al centro/)
    const elements = []
    function collect(node) {
      if (!isValidElement(node)) return
      elements.push(node)
      Children.forEach(node.props.children, collect)
    }
    collect(element)
    elements.find((node) => node.type === 'button' && node.props['aria-expanded']).props.onClick()
    elements.find((node) => node.type === 'input' && node.props.value === 'a4').props.onChange()
    elements.find((node) => node.type === 'button' && node.props.children === 'Scarica PDF').props.onClick()
    elements.find((node) => node.type === 'button' && node.props.children === 'Stampa libretto').props.onClick()
    assert.deepEqual(actions, ['toggle', 'a4', 'download', 'print'])
    const closed = renderToStaticMarkup(createElement(ExportControls, { ...props, open: false, format: 'a4' }))
    assert.match(closed, /aria-expanded="false"/)
    assert.doesNotMatch(closed, /fronte-retro lato corto/)
  } finally {
    await server.close()
  }
})
