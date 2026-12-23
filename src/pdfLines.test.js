import { test } from 'node:test'
import { deepStrictEqual } from 'node:assert'
import { extractLines } from './pdfLines.js'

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
