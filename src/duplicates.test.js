import { test } from 'node:test'
import { deepStrictEqual, equal } from 'node:assert'
import { chooseUnresolvedDuplicates, findDuplicateMatches, similarTitles } from './duplicates.js'

test('riconosce differenze di accenti, punteggiatura e piccoli errori', () => {
  equal(similarTitles('Città di pace', 'citta di pace!'), true)
  equal(similarTitles('Canto della pace', 'Canto della paze'), true)
  equal(similarTitles('Canto della pace', 'Gioia nel cuore'), false)
  equal(similarTitles('', ''), false)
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
