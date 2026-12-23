import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { generatePdf } from './generatePdf.js'

async function fonts() {
  const path = '../node_modules/@fontsource/noto-sans/files/'
  const names = ['400-normal', '700-normal', '400-italic', '700-italic']
  const values = await Promise.all(names.map((name) => readFile(new URL(`${path}noto-sans-latin-${name}.woff`, import.meta.url))))
  return { normal: values[0], bold: values[1], italic: values[2], boldItalic: values[3] }
}

test('genera PDF A4 con copertina, strofe indivise, accenti e indice finale', async () => {
  const songs = Array.from({ length: 35 }, (_, index) => ({
    id: String(index), number: index + 1, title: `Canto ${String(35 - index).padStart(2, '0')}`,
    content: [
      { tipo: 'strofa', righe: Array.from({ length: 8 }, (_, line) => [{ tipo: 'testo', valore: `Verso ${line + 1} della strofa ${index + 1}` }]) },
      { tipo: 'ritornello', righe: [[{ tipo: 'accordo', valore: 'Do' }, { tipo: 'testo', valore: ' Città di pace' }]] },
      { tipo: 'speciale', righe: [[{ tipo: 'testo', valore: 'Parte speciale' }]] },
    ],
  }))
  const model = { heading: 'Luogo evento', title1: 'Titolo prima riga', title2: 'Titolo seconda riga', group: 'Nome gruppo', songs, index: [...songs].reverse() }
  const bytes = await generatePdf(model, await fonts())
  const loading = getDocument({ data: new Uint8Array(bytes), useSystemFonts: true })
  const document = await loading.promise
  const pages = []
  for (let number = 1; number <= document.numPages; number += 1) {
    const page = await document.getPage(number)
    assert.ok(Math.abs(page.view[2] - 595.276) < 1)
    assert.ok(Math.abs(page.view[3] - 841.89) < 1)
    pages.push((await page.getTextContent()).items)
  }
  assert.ok(pages.length >= 3)
  assert.match(pages[0].map((item) => item.str).join(' '), /Luogo evento.*Titolo prima riga.*Titolo seconda riga.*Nome gruppo/)
  assert.match(pages.at(-1).map((item) => item.str).join(' '), /INDICE ALFABETICO/)
  const allText = pages.flat().map((item) => item.str).join(' ')
  assert.match(allText, /Città di pace/)
  assert.match(allText, /\bDo\b/)
  assert.ok(allText.indexOf('1. CANTO 35') < allText.indexOf('2. CANTO 34'))
  const indexText = pages.slice(1).map((items) => items.map((item) => item.str).join(' ')).join(' ')
  assert.ok(indexText.lastIndexOf('CANTO 01') < indexText.lastIndexOf('CANTO 35'))
  const items = pages.flat()
  const normal = items.find((item) => item.str === 'Verso 1 della strofa 1')
  const bold = items.find((item) => item.str.includes('Città di pace'))
  const italic = items.find((item) => item.str === 'Parte speciale')
  assert.ok(normal && bold && italic)
  assert.notEqual(normal.fontName, bold.fontName)
  assert.notEqual(normal.fontName, italic.fontName)
  const positions = new Map()
  pages.forEach((items, page) => items.forEach((item) => {
    const match = item.str?.match(/^Verso (1|8) della strofa ([0-9]+)$/)
    if (!match) return
    const values = positions.get(match[2]) ?? []
    values.push([page, Math.round(item.transform[4])])
    positions.set(match[2], values)
  }))
  assert.equal(positions.size, 35)
  for (const values of positions.values()) assert.deepEqual(values[0], values[1])
  await loading.destroy()
})

test('conserva righe molto lunghe e strofe più alte di una colonna', async () => {
  const longWord = 'ABCDEFGH'.repeat(80)
  const song = {
    id: 'one', number: 1, title: 'Canto lungo',
    content: [{ tipo: 'speciale', righe: [
      [{ tipo: 'testo', valore: longWord }],
      ...Array.from({ length: 100 }, (_, index) => [{ tipo: 'testo', valore: `Riga speciale numero ${index + 1}` }]),
    ] }],
  }
  const bytes = await generatePdf({ heading: '', title1: 'Titolo', title2: 'Seconda riga', group: '', songs: [song], index: [song] }, await fonts())
  const loading = getDocument({ data: new Uint8Array(bytes), useSystemFonts: true })
  const document = await loading.promise
  let text = ''
  for (let number = 1; number <= document.numPages; number += 1) {
    text += (await (await document.getPage(number)).getTextContent()).items.map((item) => item.str).join(' ')
  }
  assert.ok(text.replace(/\s+/g, '').includes(longWord))
  assert.match(text, /Riga speciale numero 100/)
  assert.match(text, /INDICE ALFABETICO/)
  await loading.destroy()
})
