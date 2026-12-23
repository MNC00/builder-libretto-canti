import { test } from 'node:test'
import { deepStrictEqual, equal } from 'node:assert'
import { reviewNeedsRecovery, toggleExclusion, updateReviewedSong } from './pdfReviewState.js'

test('una revisione richiede conferma solo se ha lavoro o errori da recuperare', () => {
  const saved = { status: 'saved', choice: '' }
  const excluded = { status: 'pending', choice: 'exclude' }
  equal(reviewNeedsRecovery([saved, excluded], ''), false)
  equal(reviewNeedsRecovery([saved, { status: 'pending', choice: '' }], ''), true)
  equal(reviewNeedsRecovery([saved, { status: 'error', choice: '' }], ''), true)
  equal(reviewNeedsRecovery([saved], 'Errore di rete'), true)
})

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

test('una modifica al testo richiede di riconsiderare la sostituzione', () => {
  const candidate = { song: { titolo: 'Canto', contenuto: [] }, choice: 'replace', targetId: '1', status: 'pending', error: '' }
  const updated = updateReviewedSong(candidate, (song) => ({ ...song, contenuto: [{}] }))
  equal(updated.choice, '')
  equal(updated.targetId, '')
})
