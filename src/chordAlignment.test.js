import { test } from 'node:test'
import { deepStrictEqual, equal } from 'node:assert'
import { moveChord, readAlignment, writeAlignment } from './chordAlignment.js'

test('sposta un accordo di un carattere Unicode senza alterare testo e altri accordi', () => {
  const original = [
    { tipo: 'accordo', valore: 'Do' }, { tipo: 'testo', valore: '🎵a' },
    { tipo: 'accordo', valore: 'Sol' }, { tipo: 'accordo', valore: 'Re' },
  ]
  const row = readAlignment(original)
  equal(row.characters.length, 2)
  deepStrictEqual(writeAlignment(row.characters, moveChord(row, 0, 1)), [
    { tipo: 'testo', valore: '🎵' }, { tipo: 'accordo', valore: 'Do' },
    { tipo: 'testo', valore: 'a' }, { tipo: 'accordo', valore: 'Sol' },
    { tipo: 'accordo', valore: 'Re' },
  ])
  deepStrictEqual(moveChord(row, 0, -1), row.chords)
  deepStrictEqual(moveChord(row, 1, 1), row.chords)
})

test('riconosce una riga legacy di soli accordi senza reinterpretarla', () => {
  equal(readAlignment([{ tipo: 'accordo', valore: 'RE  SOL' }]).legacy, true)
})
