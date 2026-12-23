import { test } from 'node:test'
import { deepStrictEqual } from 'node:assert'
import { bookletSongVersions, createBookletModel } from './bookletModel.js'

test('mantiene ordine e versioni e ordina alfabeticamente senza cambiare i numeri', () => {
  const booklet = { libretto_canti: [
    { id: 'b', posizione: 2, versione: 'solo_testo', canti_solo_testo: { titolo: 'Alba', contenuto: ['solo'] } },
    { id: 'a', posizione: 1, versione: 'con_accordi', canti_solo_testo: { titolo: 'Zeta', contenuto: ['solo'], canti_con_accordi: { contenuto: ['accordi'] } } },
  ] }
  const model = createBookletModel(booklet, true)
  deepStrictEqual(model.songs.map((item) => item.content), [['accordi'], ['solo']])
  deepStrictEqual(model.index.map((item) => item.number), [2, 1])
  deepStrictEqual(createBookletModel(booklet, false).songs[0].content, ['solo'])
})

test('sceglie globalmente gli accordi disponibili e ripiega sul testo', () => {
  const songs = [{ id: 'a', canti_con_accordi: { canto_id: 'a' } }, { id: 'b', canti_con_accordi: null }]
  const selected = [{ id: 'a' }, { id: 'b' }, { id: 'a' }]
  deepStrictEqual(bookletSongVersions(selected, songs, false).map((song) => song.versione), ['solo_testo', 'solo_testo', 'solo_testo'])
  deepStrictEqual(bookletSongVersions(selected, songs, true).map((song) => song.versione), ['con_accordi', 'solo_testo', 'con_accordi'])
  const booklet = { per_musicisti: true, libretto_canti: [
    { id: 'a', posizione: 1, versione: 'solo_testo', canti_solo_testo: { titolo: 'A', contenuto: ['testo'], canti_con_accordi: { contenuto: ['accordi'] } } },
    { id: 'b', posizione: 2, versione: 'solo_testo', canti_solo_testo: { titolo: 'B', contenuto: ['testo'], canti_con_accordi: null } },
  ] }
  deepStrictEqual(createBookletModel(booklet, true).songs.map((song) => song.content), [['accordi'], ['testo']])
  deepStrictEqual(createBookletModel({ ...booklet, per_musicisti: false }, true).songs.map((song) => song.content), [['testo'], ['testo']])
})
