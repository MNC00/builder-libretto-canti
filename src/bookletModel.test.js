import { test } from 'node:test'
import { deepStrictEqual } from 'node:assert'
import { bookletSongOptions, convertBookletSongs, copyBookletPayload, createBookletModel } from './bookletModel.js'

test('copia i momenti di ogni occorrenza in una nuova bozza indipendente', () => {
  const booklet = { titolo_riga_1: 'Titolo', titolo_riga_2: 'Due', intestazione: 'Luogo', nome_gruppo: 'Gruppo', pubblicato: true, modalita: 'misto', libretto_canti: [
    { canto_id: 'a', posizione: 2, versione: 'con_accordi', momento: 'Finale' },
    { canto_id: 'a', posizione: 1, versione: 'solo_testo', momento: 'Ingresso' },
  ] }
  const copy = copyBookletPayload(booklet)
  deepStrictEqual(copy.canti, [{ id: 'a', versione: 'solo_testo', momento: 'Ingresso' }, { id: 'a', versione: 'con_accordi', momento: 'Finale' }])
  deepStrictEqual([copy.titolo_riga_1, copy.pubblicato, copy.modalita], ['Copia di Titolo', false, 'misto'])
  deepStrictEqual(booklet.libretto_canti.map((entry) => entry.posizione), [2, 1])
})

test('mantiene ordine e versioni e ordina alfabeticamente senza cambiare i numeri', () => {
  const booklet = { libretto_canti: [
    { id: 'b', posizione: 2, versione: 'solo_testo', momento: 'Finale', canti_solo_testo: { titolo: 'Alba', contenuto: ['solo'] } },
    { id: 'a', posizione: 1, versione: 'con_accordi', canti_solo_testo: { titolo: 'Zeta', contenuto: ['solo'], canti_con_accordi: { contenuto: ['accordi'] } } },
  ] }
  const model = createBookletModel(booklet, true)
  deepStrictEqual(model.songs.map((item) => item.content), [['accordi'], ['solo']])
  deepStrictEqual(model.index.map((item) => item.number), [2, 1])
  deepStrictEqual(model.songs.map((item) => item.moment), ['', 'Finale'])
  deepStrictEqual(createBookletModel(booklet, false).songs[0].content, ['solo'])
})

test('offre le versioni appropriate e converte la scaletta per modalità', () => {
  const songs = [{ id: 'a', titolo: 'A', canti_con_accordi: { canto_id: 'a' } }, { id: 'b', titolo: 'B', canti_con_accordi: null }]
  const selected = [{ id: 'a', versione: 'solo_testo' }, { id: 'b', versione: 'solo_testo' }, { id: 'a', versione: 'con_accordi' }]
  deepStrictEqual(bookletSongOptions(songs, 'solo_testo').map((song) => song.versione), ['solo_testo', 'solo_testo'])
  deepStrictEqual(bookletSongOptions(songs, 'musicisti').map((song) => [song.id, song.versione]), [['a', 'con_accordi']])
  deepStrictEqual(bookletSongOptions(songs, 'misto').map((song) => [song.id, song.versione]), [['a', 'solo_testo'], ['a', 'con_accordi'], ['b', 'solo_testo']])
  deepStrictEqual(convertBookletSongs(selected, songs, 'solo_testo').songs.map((song) => song.versione), ['solo_testo', 'solo_testo', 'solo_testo'])
  const musicians = convertBookletSongs(selected, songs, 'musicisti')
  deepStrictEqual(musicians.songs.map((song) => song.versione), ['con_accordi', 'con_accordi'])
  deepStrictEqual(musicians.removed.map((song) => song.id), ['b'])
  deepStrictEqual(convertBookletSongs(selected, songs, 'misto').songs, selected)
})

test('lettura e stampa rispettano modalità e versioni della scaletta', () => {
  const booklet = { modalita: 'misto', libretto_canti: [
    { id: 'a', posizione: 1, versione: 'solo_testo', canti_solo_testo: { titolo: 'A', contenuto: ['testo'], canti_con_accordi: { contenuto: ['accordi'] } } },
    { id: 'b', posizione: 2, versione: 'solo_testo', canti_solo_testo: { titolo: 'B', contenuto: ['testo'], canti_con_accordi: null } },
    { id: 'c', posizione: 3, versione: 'con_accordi', canti_solo_testo: { titolo: 'A', contenuto: ['testo'], canti_con_accordi: { contenuto: ['accordi'] } } },
  ] }
  deepStrictEqual(createBookletModel(booklet, true).songs.map((song) => song.content), [['testo'], ['testo'], ['accordi']])
  deepStrictEqual(createBookletModel(booklet, false).songs.map((song) => song.content), [['testo'], ['testo'], ['testo']])
  deepStrictEqual(createBookletModel({ ...booklet, modalita: 'musicisti' }, true).songs.map((song) => song.content), [['accordi'], ['testo'], ['accordi']])
  deepStrictEqual(createBookletModel({ ...booklet, modalita: 'solo_testo' }, true).songs.map((song) => song.content), [['testo'], ['testo'], ['testo']])
})
