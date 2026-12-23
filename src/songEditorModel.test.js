import { test } from 'node:test'
import { deepStrictEqual, equal, throws } from 'node:assert'
import { fromEditorDocument, toEditorDocument, fromRichDocument, toRichDocument, textOnlyContent } from './songEditorModel.js'

test('converte senza perdite sezioni, righe vuote, spazi, parentesi e accordi misti', () => {
  const content = [
    { tipo: 'strofa', righe: [
      [{ tipo: 'testo', valore: '  Parole [Do] ' }, { tipo: 'accordo', valore: 'Sol' }, { tipo: 'testo', valore: ' fine ' }],
      [],
      [{ tipo: 'accordo', valore: 'RE  LA' }],
    ] },
    { tipo: 'ritornello', righe: [[{ tipo: 'testo', valore: 'Ritornello' }]] },
    { tipo: 'speciale', righe: [] },
    { tipo: 'strofa', righe: [[{ tipo: 'testo', valore: '' }]] },
  ]
  const document = toEditorDocument(content)
  equal(document.text, '  Parole [Do] Sol fine \n\nRE  LA\n\nRitornello\n\n\n\n')
  deepStrictEqual(fromEditorDocument(document), content)
})

test('rifiuta esplicitamente contenuti e documenti non rappresentabili', () => {
  throws(() => toEditorDocument([{ tipo: 'strofa', righe: [[{ tipo: 'testo', valore: 'una\ndue' }]] }]), /non può essere rappresentato/)
  const document = toEditorDocument([{ tipo: 'strofa', righe: [[{ tipo: 'testo', valore: 'testo' }]] }])
  document.text += '!'
  throws(() => fromEditorDocument(document), /non può essere rappresentato/)
})

test('mantiene accordi, righe e sezioni durante la conversione per l’editor', () => {
  const content = [
    { tipo: 'strofa', righe: [[{ tipo: 'testo', valore: 'Parole [Do] ' }, { tipo: 'accordo', valore: 'Sol' }], []] },
    { tipo: 'ritornello', righe: [[{ tipo: 'testo', valore: 'Ritornello' }]] },
    { tipo: 'ritornello', righe: [[{ tipo: 'testo', valore: 'Ancora' }]] },
  ]
  deepStrictEqual(fromRichDocument(toRichDocument(content)), content)
  throws(() => toRichDocument([{ tipo: 'strofa', righe: [] }]), /non può essere rappresentato/)
  throws(() => toRichDocument([{ tipo: 'strofa', righe: [[]], extra: true }]), /non può essere rappresentato/)
  throws(() => toRichDocument([{ tipo: 'strofa', righe: [[{ tipo: 'accordo', valore: '' }]] }]), /non può essere rappresentato/)
})

test('anteprima solo testo elimina le righe di soli accordi come il salvataggio', () => {
  const content = [{ tipo: 'strofa', righe: [
    [{ tipo: 'accordo', valore: 'Do' }],
    [{ tipo: 'testo', valore: 'Voce ' }, { tipo: 'accordo', valore: 'Sol' }],
    [],
  ] }]
  deepStrictEqual(textOnlyContent(content), [{ tipo: 'strofa', righe: [[{ tipo: 'testo', valore: 'Voce ' }], []] }])
})

test('normalizza le sillabazioni anche tra frammenti solo nella versione derivata', () => {
  const content = [{ tipo: 'strofa', righe: [[
    { tipo: 'testo', valore: 'men ' }, { tipo: 'accordo', valore: 'Do' },
    { tipo: 'testo', valore: '- ti - re [nota]' },
  ]] }]
  const result = textOnlyContent(content)
  equal(result[0].righe[0].map((part) => part.valore).join(''), 'mentire [nota]')
  equal(content[0].righe[0][2].valore, '- ti - re [nota]')
  const plain = [{ tipo: 'strofa', righe: [[{ tipo: 'testo', valore: 'men - ti' }]] }]
  deepStrictEqual(textOnlyContent(plain), plain)
})
