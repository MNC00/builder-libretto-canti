import { test } from 'node:test'
import { deepStrictEqual } from 'node:assert'
import { extractLines, extractPositionedLines, orderPositionedLines } from './pdfLines.js'

const item = (str, x, y, width, hasEOL = false) => ({ str, transform: [1, 0, 0, 1, x, y], width, hasEOL })

test('ricompone le righe dai frammenti di testo e dalle loro posizioni', () => {
  deepStrictEqual(extractLines([
    item('Titolo', 10, 100, 25, true),
    item('Primo', 10, 80, 20),
    item('verso', 35, 80, 20),
    item('secondo', 10, 60, 30),
    { type: 'endMarkedContent' },
  ]), ['Titolo', 'Primo verso', 'secondo'])
})

test('mantiene frammenti contigui e spazi già presenti', () => {
  deepStrictEqual(extractLines([
    item('Do', 0, 10, 10),
    item('m', 10, 10, 5),
    item(' testo', 20, 10, 20, true),
  ]), ['Dom testo'])
})

test('mantiene le coordinate e la separazione delle righe per la ricostruzione', () => {
  const lines = extractPositionedLines([
    item('Do', 20, 100, 8),
    item('Sol', 60, 100, 12, true),
    item('Verso', 10, 85, 25, true),
    item('Seconda strofa', 10, 50, 50, true),
  ])
  deepStrictEqual(lines.map((line) => line.text), ['Do Sol', 'Verso', 'Seconda strofa'])
  deepStrictEqual(lines[0].fragments.map(({ x, y, width }) => ({ x, y, width })), [
    { x: 20, y: 100, width: 8 },
    { x: 60, y: 100, width: 12 },
  ])
  deepStrictEqual(lines.map((line) => line.y), [100, 85, 50])
})

test('riordina accordi sopra i versi, riconosce le strofe e rimuove sovrastampe identiche', () => {
  const layout = orderPositionedLines(extractPositionedLines([
    item('TITOLO', 10, 100, 30, true), item('TITOLO', 10, 100, 30, true),
    item('Verso', 10, 80, 25, true), item('Do', 20, 90, 8, true),
    item('Altro verso', 10, 40, 50, true), item('Sol', 20, 50, 12, true),
  ]))
  deepStrictEqual(layout.map((line) => line.text), ['TITOLO', 'Do', 'Verso', 'Sol', 'Altro verso'])
  deepStrictEqual(layout.map((line) => line.breakBefore), [false, false, false, true, false])
})

test('legge colonne separate dall’alto in basso senza mescolarle', () => {
  const layout = orderPositionedLines(extractPositionedLines([
    item('Titolo', 100, 120, 100, true),
    item('Sinistra uno', 10, 90, 60, true), item('Destra uno...', 160, 90, 60, true),
    item('Sinistra due', 10, 70, 60, true), item('Destra due...', 160, 70, 60, true),
    item('Sinistra tre', 10, 50, 60, true), item('Destra tre...', 160, 50, 60, true),
  ]))
  deepStrictEqual(layout.map((line) => line.text), [
    'Titolo', 'Sinistra uno', 'Sinistra due', 'Sinistra tre', 'Destra uno...', 'Destra due...', 'Destra tre...',
  ])
})

test('mantiene spazi e coordinate distinti anche tra pagine indipendenti', () => {
  const first = orderPositionedLines(extractPositionedLines([item('Do   Sol', 10, 30, 40, true)]))
  const second = orderPositionedLines(extractPositionedLines([item('Testo  finale', 10, 80, 60, true)]))
  deepStrictEqual([first[0].text, second[0].text], ['Do   Sol', 'Testo  finale'])
  deepStrictEqual([first[0].y, second[0].y], [30, 80])
})
