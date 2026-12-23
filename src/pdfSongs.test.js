import { test } from 'node:test'
import { deepStrictEqual, equal } from 'node:assert'
import { detectSongs } from './pdfSongs.js'

test('separa titoli numerati e maiuscoli tra pagine e riconosce accordi', () => {
  const songs = detectSongs([
    { lines: ['1. PRIMO CANTO', 'Do Sol', 'Testo [Rem] qui'] },
    { lines: ['continua', '2 SECONDO CANTO', 'G7', 'Altro testo'] },
  ], 'libretto.pdf')
  deepStrictEqual(songs.map(({ titolo, accordi }) => ({ titolo, accordi })), [
    { titolo: 'PRIMO CANTO', accordi: true },
    { titolo: 'SECONDO CANTO', accordi: true },
  ])
  deepStrictEqual(songs[0].contenuto[0].righe[1], [
    { tipo: 'testo', valore: 'Testo ' },
    { tipo: 'accordo', valore: 'Rem' },
    { tipo: 'testo', valore: ' qui' },
  ])
  equal(songs[0].contenuto[0].righe.length, 3)
})

test('non interpreta parole o parentesi non musicali come accordi', () => {
  const songs = detectSongs([{ lines: ['TITOLO', 'La casa è qui', 'Voce [solo] libera', 'Rit.', 'ritorno'] }], 'canto.pdf')
  equal(songs.length, 1)
  equal(songs[0].accordi, false)
  deepStrictEqual(songs[0].contenuto[0].righe[1], [{ tipo: 'testo', valore: 'Voce [solo] libera' }])
})

test('conserva il testo iniziale senza titolo e ignora pagine in errore', () => {
  const songs = detectSongs([{ lines: ['testo iniziale'] }, { error: 'pagina non leggibile' }, { lines: ['CANTO NUOVO', 'altro testo'] }], 'raccolta.pdf')
  deepStrictEqual(songs.map((song) => song.titolo), ['raccolta', 'CANTO NUOVO'])
  equal(songs[0].contenuto[0].righe[0][0].valore, 'testo iniziale')
})
