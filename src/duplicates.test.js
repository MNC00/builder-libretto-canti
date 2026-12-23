import { test } from 'node:test'
import { deepStrictEqual, equal } from 'node:assert'
import { chooseUnresolvedDuplicates, findDuplicateMatches, hasChords, similarTitles, titleSimilarity } from './duplicates.js'

test('riconosce differenze di accenti, punteggiatura e piccoli errori', () => {
  equal(similarTitles('Città di pace', 'citta di pace!'), true)
  equal(similarTitles('Canto della pace', 'Canto della paze'), true)
  equal(similarTitles('Canto della pace', 'Gioia nel cuore'), false)
  equal(similarTitles('', ''), false)
})

test('mantiene distinti i record con lo stesso titolo e valuta le modifiche agli accordi', () => {
  const first = { id: '1', titolo: 'Albero' }
  const second = { id: '2', titolo: 'Albero' }
  deepStrictEqual(findDuplicateMatches(['Albero'], [first, second])[0].archive, [first, second])
  equal(hasChords([{ righe: [[{ tipo: 'testo', valore: 'Canto' }]] }]), false)
  equal(hasChords([{ righe: [[{ tipo: 'accordo', valore: 'Do' }, { tipo: 'testo', valore: 'Canto' }]] }]), true)
  equal(titleSimilarity('Canto della pace', 'Canto di pace') > titleSimilarity('Canto della pace', 'Notte stellata'), true)
})

test('distingue duplicati dell’archivio e del gruppo, anche con titoli identici', () => {
  const matches = findDuplicateMatches(['Albero', 'Albero', 'Nuvola'], ['Albero', 'Albero'])
  deepStrictEqual(matches, [
    { archive: ['Albero'], batch: [1] },
    { archive: ['Albero'], batch: [0] },
    { archive: [], batch: [] },
  ])
})

test('la scelta collettiva cambia solo duplicati senza scelta non ancora salvati', () => {
  const candidates = [
    { choice: '', status: 'pending', error: '' },
    { choice: 'include', status: 'pending', error: '' },
    { choice: '', status: 'saved', error: '' },
    { choice: '', status: 'pending', error: '' },
  ]
  const duplicate = { archive: ['Albero'], batch: [] }
  const result = chooseUnresolvedDuplicates(candidates, [duplicate, duplicate, duplicate, { archive: [], batch: [] }], 'exclude')
  deepStrictEqual(result.map((candidate) => candidate.choice), ['exclude', 'include', '', ''])
  equal(candidates[0].choice, '')
})
