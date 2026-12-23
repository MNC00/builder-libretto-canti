import { test } from 'node:test'
import { deepStrictEqual, equal } from 'node:assert'
import { formatReplacementConflict, getReplacementConflicts, reviewNeedsRecovery, toggleExclusion, updateReviewedSong } from './pdfReviewState.js'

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

test('individua ogni conflitto tra sostituzioni attive e ne descrive i titoli', () => {
  const candidate = (titolo, targetId, choice = 'replace', status = 'pending') => ({ song: { titolo }, targetId, choice, status })
  const candidates = [
    candidate('CANONI DI TAIZE', 'a'),
    candidate('Altro', 'b'),
    candidate('CANONI DI TAIZÈ 2', 'a'),
    candidate('Terzo', 'a'),
    candidate('Salvato', 'b', 'replace', 'saved'),
    candidate('Escluso', 'a', 'exclude'),
    candidate('Nuovo', 'a', 'include'),
    candidate('Senza destinazione', ''),
    candidate('Altro ancora', 'b'),
  ]
  const conflicts = getReplacementConflicts(candidates, [{ id: 'a', titolo: 'CANONI DI TAIZE' }, { id: 'b', titolo: 'ALTRO' }])
  deepStrictEqual(conflicts.map(({ targetId, indices }) => ({ targetId, indices })), [
    { targetId: 'a', indices: [0, 2, 3] },
    { targetId: 'b', indices: [1, 8] },
  ])
  equal(formatReplacementConflict(conflicts[0], candidates), 'Conflitto su "CANONI DI TAIZE": selezionato da "1. CANONI DI TAIZE", "3. CANONI DI TAIZÈ 2" e "4. Terzo"')
  equal(formatReplacementConflict(conflicts[1], candidates), 'Conflitto su "ALTRO": selezionato da "2. Altro" e "9. Altro ancora"')

  candidates[2].choice = 'include'
  candidates[3].targetId = 'c'
  deepStrictEqual(getReplacementConflicts(candidates, []).map(({ targetTitle, indices }) => ({ targetTitle, indices })), [
    { targetTitle: 'Canto non più disponibile (b)', indices: [1, 8] },
  ])
})
