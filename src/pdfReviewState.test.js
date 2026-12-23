import { test } from 'node:test'
import { deepStrictEqual, equal } from 'node:assert'
import { toggleExclusion, updateReviewedSong } from './pdfReviewState.js'

test('esclude un canto con errore e consente di reincluderlo senza alterare quelli salvati', () => {
  const candidate = { song: { titolo: 'Canto' }, choice: '', status: 'error', error: 'Testo mancante' }
  const excluded = toggleExclusion(candidate)
  deepStrictEqual(excluded, { ...candidate, choice: 'exclude', status: 'pending', error: '' })
  equal(toggleExclusion(excluded).choice, '')
  const saved = { ...candidate, status: 'saved' }
  equal(toggleExclusion(saved), saved)
})

test('le modifiche al titolo mantengono l’esclusione ma azzerano la scelta di un duplicato', () => {
  const candidate = { song: { titolo: 'Prima' }, choice: 'exclude', status: 'pending', error: '' }
  const change = (song) => ({ ...song, titolo: 'Dopo' })
  equal(updateReviewedSong(candidate, change).choice, 'exclude')
  equal(updateReviewedSong({ ...candidate, choice: 'include' }, change).choice, '')
})
