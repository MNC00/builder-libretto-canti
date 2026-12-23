import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { generatePdf } from './generatePdf.js'

async function fonts() {
  const path = '../node_modules/@fontsource/noto-sans/files/'
  const names = ['400-normal', '700-normal', '400-italic', '700-italic']
  const values = await Promise.all(names.map((name) => readFile(new URL(`${path}noto-sans-latin-${name}.woff`, import.meta.url))))
  const [serifNormal, serifBold, monoNormal, monoBold] = await Promise.all([
    '../node_modules/@fontsource/noto-serif/files/noto-serif-latin-400-normal.woff',
    '../node_modules/@fontsource/noto-serif/files/noto-serif-latin-700-normal.woff',
    '../node_modules/@fontsource/noto-sans-mono/files/noto-sans-mono-latin-400-normal.woff',
    '../node_modules/@fontsource/noto-sans-mono/files/noto-sans-mono-latin-700-normal.woff',
  ].map((file) => readFile(new URL(file, import.meta.url))))
  return { normal: values[0], bold: values[1], italic: values[2], boldItalic: values[3], serifNormal, serifBold, monoNormal, monoBold }
}

test('applica dimensioni e font di copertina selezionati in entrambi i formati', async () => {
  const song = { id: 'one', number: 1, title: 'Canto', chords: true, content: [{ tipo: 'strofa', righe: [[{ tipo: 'testo', valore: '[Do]Verso' }]] }] }
  const model = { heading: 'Evento', title1: 'Titolo', title2: 'Seconda', group: 'Gruppo', songs: [song], index: [song] }
  for (const format of ['a4', 'booklet']) {
    for (const fontSize of [8, 13]) {
      const options = { fontSize, coverFonts: { heading: 'serif', title: 'mono', group: 'italic' } }
      const loading = getDocument({ data: new Uint8Array(await generatePdf(model, await fonts(), format, options)), useSystemFonts: true })
      const document = await loading.promise
      const items = []
      for (let number = 1; number <= document.numPages; number += 1) items.push(...(await (await document.getPage(number)).getTextContent()).items)
      const heading = items.find((item) => item.str === 'Evento')
      const title = items.find((item) => item.str === 'Titolo')
      const group = items.find((item) => item.str === 'Gruppo')
      const lyric = items.find((item) => item.str === 'Verso')
      const chord = items.find((item) => item.str === 'Do')
      assert.ok(heading && title && group && lyric && chord, `${format}: testi`)
      assert.equal(new Set([heading.fontName, title.fontName, group.fontName]).size, 3)
      assert.ok(Math.abs(lyric.transform[0] - fontSize) < 0.1, `${format}: dimensione testo`)
      assert.ok(Math.abs(chord.transform[0] - fontSize) < 0.1, `${format}: dimensione accordo`)
      assert.ok(chord.transform[5] > lyric.transform[5])
      await loading.destroy()
    }
  }
  await assert.rejects(() => generatePdf(model, {}, 'a4', { fontSize: 14 }), /da 8 a 13/)
})

test('mantiene il momento sopra il titolo nei PDF A4 e opuscolo', async () => {
  const song = { id: 'one', number: 1, title: 'Canto unico', moment: 'Ingresso', content: [{ tipo: 'strofa', righe: [[{ tipo: 'testo', valore: 'Testo' }]] }] }
  const model = { heading: '', title1: 'Titolo', title2: '', group: '', songs: [song], index: [song] }
  for (const format of ['a4', 'booklet']) {
    const loading = getDocument({ data: new Uint8Array(await generatePdf(model, await fonts(), format)), useSystemFonts: true })
    const document = await loading.promise
    let found = false
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const items = (await (await document.getPage(pageNumber)).getTextContent()).items
      const moment = items.find((item) => item.str === 'Ingresso')
      const title = items.find((item) => item.str === '1. CANTO UNICO')
      if (moment && title) {
        assert.ok(moment.transform[5] > title.transform[5])
        found = true
      }
    }
    assert.ok(found, format)
    await loading.destroy()
  }
})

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

test('impone opuscolo A5 con bianchi prima dell’indice anche multipagina', async () => {
  for (const indexLength of [1, 150]) {
    const song = { id: 'one', number: 1, title: 'Canto unico', content: [{ tipo: 'strofa', righe: [[{ tipo: 'testo', valore: 'Testo unico' }]] }] }
    const index = Array.from({ length: indexLength }, (_, index) => ({ number: index + 1, title: `Indice numero ${String(index + 1).padStart(3, '0')}` }))
    const bytes = await generatePdf({ heading: 'Evento', title1: 'Copertina unica', title2: 'Secondo titolo', group: 'Gruppo', songs: [song], index }, await fonts(), 'booklet')
    const loading = getDocument({ data: new Uint8Array(bytes), useSystemFonts: true })
    const document = await loading.promise
    const total = document.numPages * 2
    assert.equal(total % 4, 0)
    if (indexLength === 150) assert.equal(total, 8)
    const logical = Array(total).fill('')
    for (let sheet = 0; sheet < document.numPages / 2; sheet += 1) {
      const positions = [[total - 1 - sheet * 2, sheet * 2], [sheet * 2 + 1, total - 2 - sheet * 2]]
      for (let side = 0; side < 2; side += 1) {
        const page = await document.getPage(sheet * 2 + side + 1)
        assert.ok(Math.abs(page.view[2] - 841.89) < 1)
        assert.ok(Math.abs(page.view[3] - 595.276) < 1)
        for (const item of (await page.getTextContent()).items) {
          if (!item.str.trim()) continue
          const half = item.transform[4] < 841.89 / 2 ? 0 : 1
          const x = item.transform[4] - half * 841.89 / 2
          assert.ok(x >= 14 * 72 / 25.4 - 0.1, `${item.str}: margine sinistro`)
          assert.ok(x + item.width <= 841.89 / 2 - 14 * 72 / 25.4 + 0.1, `${item.str}: margine destro`)
          assert.ok(item.transform[5] >= 12 * 72 / 25.4 - 0.1, `${item.str}: margine inferiore`)
          assert.ok(item.transform[5] + item.height <= 595.276 - 12 * 72 / 25.4 + 1, `${item.str}: margine superiore`)
          if (['Evento', 'Copertina unica', 'Secondo titolo', 'Gruppo'].includes(item.str)) {
            assert.equal(positions[side][half], 0)
            assert.ok(Math.abs(item.transform[4] + item.width / 2 - 841.89 * 0.75) < 1)
          }
          logical[positions[side][half]] += `${item.str} `
        }
      }
    }
    assert.match(logical[0], /Copertina unica/)
    assert.match(logical[1], /Testo unico/)
    const indexStart = logical.findIndex((text) => text.includes('INDICE ALFABETICO'))
    assert.ok(indexStart > 1)
    assert.ok(logical.slice(2, indexStart).every((text) => !text.trim()))
    assert.match(logical.at(-1), new RegExp(`INDICE NUMERO ${String(indexLength).padStart(3, '0')}`))
    if (indexLength > 1) assert.ok(indexStart < total - 1)
    await loading.destroy()
  }
})

test('mantiene una strofa A5 sovradimensionata unita con accordi e grassetto', async () => {
  const song = {
    id: 'one', number: 1, title: 'Canto lungo', chords: true,
    content: [
      { tipo: 'strofa', righe: [[{ tipo: 'testo', valore: 'Verso normale' }]] },
      { tipo: 'ritornello', righe: Array.from({ length: 80 }, (_, index) => [{ tipo: 'testo', valore: `[Do]Voce ${String(index + 1).padStart(3, '0')}` }]) },
    ],
  }
  const bytes = await generatePdf({ heading: '', title1: 'Titolo', title2: '', group: '', songs: [song], index: [song] }, await fonts(), 'booklet')
  const loading = getDocument({ data: new Uint8Array(bytes), useSystemFonts: true })
  const document = await loading.promise
  const voices = []
  let normal
  for (let number = 1; number <= document.numPages; number += 1) {
    const items = (await (await document.getPage(number)).getTextContent()).items
    for (const item of items) {
      if (item.str.includes('Verso normale')) normal = item
      if (/Voce \d{3}/u.test(item.str)) voices.push({ ...item, page: number, half: item.transform[4] < 841.89 / 2 ? 0 : 1 })
    }
    const chord = items.find((item) => item.str === 'Do')
    const lyric = items.find((item) => item.str.includes('Voce 001'))
    if (lyric) {
      assert.ok(chord)
      assert.equal(Math.round(chord.transform[4]), Math.round(lyric.transform[4]))
      assert.ok(chord.transform[5] > lyric.transform[5])
    }
  }
  assert.equal(voices.length, 80)
  assert.ok(voices.every((item) => item.page === voices[0].page && item.half === voices[0].half && item.transform[5] >= 25))
  assert.ok(normal)
  assert.notEqual(normal.fontName, voices[0].fontName)
  await loading.destroy()
})
