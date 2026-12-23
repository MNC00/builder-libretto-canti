import { test } from 'node:test'
import { deepStrictEqual, throws } from 'node:assert'
import { fromChordProSections, toChordProSections } from './chordPro.js'

test('mantiene sezioni, Unicode, accordi multipli e parentesi letterali', () => {
  const content = [
    { tipo: 'strofa', righe: [[
      { tipo: 'testo', valore: 'È [testo] \\ {nota} ' }, { tipo: 'accordo', valore: 'Do' },
      { tipo: 'accordo', valore: 'Sol' }, { tipo: 'testo', valore: 'città' },
    ]] },
    { tipo: 'ritornello', righe: [[{ tipo: 'accordo', valore: 'RE7 MI-' }], [{ tipo: 'testo', valore: '' }], []] },
  ]
  deepStrictEqual(fromChordProSections(toChordProSections(content)), content)
})

test('rifiuta sintassi incompleta e contenuti non rappresentabili senza modificarli', () => {
  for (const text of ['[Do', 'testo]', '\\q', '{title: esempio}', '[]']) {
    throws(() => fromChordProSections([{ tipo: 'strofa', text }]))
  }
  throws(() => toChordProSections([{ tipo: 'strofa', extra: true, righe: [[]] }]))
})
