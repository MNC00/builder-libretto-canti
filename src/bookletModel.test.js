import { test } from 'node:test'
import { deepStrictEqual } from 'node:assert'
import { bookletSongOptions, convertBookletSongs, copyBookletPayload, createBookletModel, formatBookletRemovalConfirmation } from './bookletModel.js'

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

test('converte le occorrenze disponibili senza alterare ordine, identità o momenti', () => {
  const catalog = [
    { id: 'a', titolo: 'Alba', canti_con_accordi: { canto_id: 'a' } },
    { id: 'b', titolo: 'Benedizione', canti_con_accordi: null },
    { id: 'c', titolo: 'Canto', canti_con_accordi: { canto_id: 'c' } },
  ]
  const selected = [
    { key: '1', id: 'a', versione: 'solo_testo', momento: 'Ingresso' },
    { key: '2', id: 'b', versione: 'solo_testo', momento: 'Offertorio' },
    { key: '3', id: 'c', versione: 'con_accordi', momento: 'Finale' },
    { key: '4', id: 'a', versione: 'con_accordi', momento: 'Comunione' },
  ]
  const musicians = convertBookletSongs(selected, catalog, 'musicisti')
  deepStrictEqual(musicians.songs, [selected[0], selected[2], selected[3]].map((song) => ({ ...song, versione: 'con_accordi' })))
  deepStrictEqual(musicians.removed, [selected[1]])
  deepStrictEqual(convertBookletSongs(selected, catalog, 'solo_testo'), {
    songs: selected.map((song) => ({ ...song, versione: 'solo_testo' })), removed: [],
  })
  deepStrictEqual(convertBookletSongs(selected, [], 'misto'), { songs: selected, removed: [] })
  deepStrictEqual(selected.map((song) => song.versione), ['solo_testo', 'solo_testo', 'con_accordi', 'con_accordi'])
})

test('segnala solo i titoli incompatibili, anche se il canto è scomparso dal catalogo', () => {
  const selected = [
    { id: 'a', versione: 'con_accordi', momento: 'Ingresso' },
    { id: 'b', versione: 'solo_testo', momento: 'Finale' },
    { id: 'c', versione: 'solo_testo', momento: '' },
  ]
  const oldCatalog = [{ id: 'a', titolo: 'Alba' }, { id: 'b', titolo: 'Benedizione' }]
  const catalog = [{ id: 'b', titolo: 'Benedizione', canti_con_accordi: null }]
  const text = convertBookletSongs(selected, catalog, 'solo_testo')
  deepStrictEqual(text.songs, [selected[1]])
  deepStrictEqual(text.removed, [selected[0], selected[2]])
  deepStrictEqual(formatBookletRemovalConfirmation(text.removed, catalog, oldCatalog, 'solo_testo'),
    'I seguenti canti non hanno la versione solo testo e saranno rimossi dalla scaletta:\n- Alba\n- Canto non disponibile (c)\n\nContinuare?')
  const musicians = convertBookletSongs(selected, catalog, 'musicisti')
  deepStrictEqual(formatBookletRemovalConfirmation(musicians.removed, catalog, oldCatalog, 'musicisti'),
    'I seguenti canti non hanno la versione con accordi e saranno rimossi dalla scaletta:\n- Alba\n- Benedizione\n- Canto non disponibile (c)\n\nContinuare?')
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
