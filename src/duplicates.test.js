import { test } from 'node:test'
import { deepStrictEqual, equal } from 'node:assert'
import { chooseUnresolvedDuplicates, findDuplicateMatches, formatDuplicateScores, hasChords, similarTitles, titleSimilarity } from './duplicates.js'

const song = (titolo, text) => ({ titolo, contenuto: [{ righe: [[{ tipo: 'testo', valore: text }]] }] })

test('riconosce differenze di accenti, punteggiatura e piccoli errori', () => {
  equal(similarTitles('Città di pace', 'citta di pace!'), true)
  equal(similarTitles('Canto della pace', 'Canto della paze'), true)
  equal(similarTitles('Canto della pace', 'Gioia nel cuore'), false)
  equal(similarTitles('', ''), false)
})

test('mantiene distinti i record con lo stesso titolo e valuta le modifiche agli accordi', () => {
  const first = { id: '1', titolo: 'Albero' }
  const second = { id: '2', titolo: 'Albero' }
  deepStrictEqual(findDuplicateMatches(['Albero'], [first, second])[0].archive.map((match) => match.song), [first, second])
  equal(hasChords([{ righe: [[{ tipo: 'testo', valore: 'Canto' }]] }]), false)
  equal(hasChords([{ righe: [[{ tipo: 'accordo', valore: 'Do' }, { tipo: 'testo', valore: 'Canto' }]] }]), true)
  equal(titleSimilarity('Canto della pace', 'Canto di pace') > titleSimilarity('Canto della pace', 'Notte stellata'), true)
})

test('distingue duplicati dell’archivio e del gruppo, anche con titoli identici', () => {
  const matches = findDuplicateMatches(['Albero', 'Albero', 'Nuvola'], ['Albero', 'Albero'])
  deepStrictEqual(matches.map(({ archive, batch }) => ({
    archive: archive.map(({ song }) => song),
    batch: batch.map(({ index }) => index),
  })), [
    { archive: ['Albero'], batch: [1] },
    { archive: ['Albero'], batch: [0] },
    { archive: [], batch: [] },
  ])
})

test('normalizza numeri, pagine, punteggiatura e accordi in titoli e testo', () => {
  const first = song('1. [SOL]Città di pace (pag. 12)', '1. [Do]Gioia, nel cuore!\n2. Camminiamo insieme (pag. 14)')
  const second = song('Citta di pace', 'Gioia nel cuore\nCamminiamo insieme')
  const [match] = findDuplicateMatches([first], [second])[0].archive
  equal(match.titleScore, 1)
  equal(match.textScore, 1)
  equal(formatDuplicateScores(match), '100% titolo / 100% testo')
})

test('applica le soglie inclusive a titolo o testo, anche nel gruppo', () => {
  const reference = song('abcdefghijk', 'abcdefghijk')
  const titleAt = song('abcdefghxyz', 'diverso')
  const titleBelow = song('abcdefgxyzz', 'diverso')
  const textAt = song('altro titolo', 'abcdefghijz')
  const textBelow = song('altro titolo', 'abcdefghixz')
  const result = findDuplicateMatches([titleAt, titleBelow, textAt, textBelow], [reference])
  equal(result[0].archive[0].titleScore, 0.7)
  equal(result[1].archive.length, 0)
  equal(result[2].archive[0].textScore, 0.9)
  equal(result[3].archive.length, 0)
  const batch = findDuplicateMatches([reference, textAt], [])
  equal(batch[0].batch[0].index, 1)
  equal(batch[1].batch[0].index, 0)
  equal(batch[1].batch[0].textScore, 0.9)
})

test('testi vuoti non coincidono e frammenti accordo non influenzano il testo', () => {
  const first = song('Primo', '')
  const second = song('Secondo', '')
  equal(findDuplicateMatches([first], [second])[0].archive.length, 0)
  const chords = { titolo: 'Diverso', contenuto: [{ righe: [[{ tipo: 'accordo', valore: 'SOL' }, { tipo: 'testo', valore: 'Luce nel cuore' }]] }] }
  equal(findDuplicateMatches([chords], [song('Altro', 'Luce nel cuore')])[0].archive[0].textScore, 1)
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
