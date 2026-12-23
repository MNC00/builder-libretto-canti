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

test('riconosce gli accordi italiani maiuscoli senza dividerli come titoli', () => {
  const songs = detectSongs([{ lines: ['CANTO DI PROVA', 'DO SOL7 SIm MIm/maj7 F#m C#/G#', 'Verso sintetico'] }], 'canto.pdf')
  equal(songs.length, 1)
  equal(songs[0].accordi, true)
  deepStrictEqual(songs[0].contenuto[0].righe[0], [{ tipo: 'accordo', valore: 'DO SOL7 SIm MIm/maj7 F#m C#/G#' }])
})

test('mantiene parole ambigue come testo e le segnala senza perderle', () => {
  const [song] = detectSongs([{ lines: ['CANTO DI PROVA', 'La', 'casa è qui'] }], 'canto.pdf')
  deepStrictEqual(song.contenuto[0].righe[0], [{ tipo: 'testo', valore: 'La' }])
  equal(song.warnings.length, 1)
  equal(song.accordi, false)
})

test('usa posizione, carattere e spazi per accordi e strofe', () => {
  const layout = [
    { fragments: [{ text: 'TITOLO', x: 10, y: 100, width: 45, height: 16 }] },
    { fragments: [{ text: 'Do', x: 20, y: 80, width: 8, height: 8 }, { text: 'Sol', x: 50, y: 80, width: 12, height: 8 }] },
    { fragments: [{ text: 'Verso', x: 10, y: 70, width: 30, height: 10 }] },
    { breakBefore: true, fragments: [{ text: 'Altro', x: 10, y: 40, width: 30, height: 10 }] },
  ]
  const [song] = detectSongs([{ lines: ['TITOLO', 'Do Sol', 'Verso', 'Altro'], layout }], 'canto.pdf')
  equal(song.contenuto.length, 2)
  equal(song.contenuto[0].righe[0][0].tipo, 'accordo')
  equal(song.contenuto[0].righe[0][0].valore, '   Do      Sol')
})

test('non interpreta maiuscole non prominenti come nuovi titoli', () => {
  const layout = [
    { fragments: [{ text: 'TITOLO', x: 10, y: 100, width: 40, height: 16 }] },
    { fragments: [{ text: 'PRIMA RIGA', x: 10, y: 80, width: 70, height: 10 }] },
    { fragments: [{ text: 'testo', x: 10, y: 70, width: 30, height: 10 }] },
  ]
  const songs = detectSongs([{ lines: ['TITOLO', 'PRIMA RIGA', 'testo'], layout }], 'canto.pdf')
  equal(songs.length, 1)
  equal(songs[0].warnings.length, 1)
  equal(songs[0].contenuto[0].righe[0][0].valore, 'PRIMA RIGA')
})

test('ricompone accordi spezzati in frammenti contigui senza inserire spazi', () => {
  const layout = [
    { fragments: [{ text: 'TITOLO', x: 10, y: 100, width: 40, height: 16 }] },
    { fragments: [{ text: 'LA LA2 LA4 L', x: 10, y: 80, width: 60, height: 10 }, { text: 'A', x: 70.2, y: 80, width: 6, height: 10 }] },
    { fragments: [{ text: 'Verso', x: 10, y: 70, width: 30, height: 10 }] },
  ]
  const [song] = detectSongs([{ lines: ['TITOLO', 'LA LA2 LA4 LA', 'Verso'], layout }], 'canto.pdf')
  deepStrictEqual(song.contenuto[0].righe[0], [{ tipo: 'accordo', valore: 'LA LA2 LA4 LA' }])
})

test('la modalità canto singolo mantiene un solo canto anche con titoli e pagine successive', () => {
  const pages = [{ lines: ['1. PRIMO CANTO', 'Voce sintetica'] }, { lines: ['2. ALTRA INTESTAZIONE', 'Altro testo'] }]
  const songs = detectSongs(pages, 'canto.pdf', { mode: 'single' })
  equal(songs.length, 1)
  equal(songs[0].titolo, 'PRIMO CANTO')
  equal(songs[0].contenuto[0].righe[1][0].valore, '2. ALTRA INTESTAZIONE')
  equal(songs[0].warnings.length, 1)
  equal(detectSongs(pages, 'libretto.pdf').length, 2)
})

test('riconosce un titolo iniziale misto prominente o corrispondente al nome del file', () => {
  const layout = (titleSize) => [
    { fragments: [{ text: 'Titolo misto', x: 10, y: 100, width: 70, height: titleSize }] },
    { fragments: [{ text: 'Verso sintetico', x: 10, y: 80, width: 70, height: 10 }] },
    { fragments: [{ text: 'Altra riga', x: 10, y: 70, width: 60, height: 10 }] },
  ]
  for (const [fileName, size] of [['altro.pdf', 16], ['1. Titolo misto.pdf', 10]]) {
    const [song] = detectSongs([{ lines: ['Titolo misto', 'Verso sintetico', 'Altra riga'], layout: layout(size) }], fileName, { mode: 'single' })
    equal(song.titolo, 'Titolo misto')
    equal(song.contenuto[0].righe[0][0].valore, 'Verso sintetico')
    equal(song.warnings.length, 1)
  }
})

test('mantiene il testo iniziale e segnala il titolo di ripiego quando è incerto', () => {
  const layout = [
    { fragments: [{ text: 'Una prima riga', x: 10, y: 100, width: 70, height: 10 }] },
    { fragments: [{ text: 'Un altra riga', x: 10, y: 80, width: 70, height: 10 }] },
  ]
  const [song] = detectSongs([{ lines: ['Una prima riga', 'Un altra riga'], layout }], 'canto.pdf', { mode: 'single' })
  equal(song.titolo, 'canto')
  equal(song.contenuto[0].righe[0][0].valore, 'Una prima riga')
  equal(song.warnings.length, 1)
})
