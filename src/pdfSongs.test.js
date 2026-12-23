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
  deepStrictEqual(song.contenuto[0].righe[0], [
    { tipo: 'testo', valore: 'Ve' }, { tipo: 'accordo', valore: 'Do' },
    { tipo: 'testo', valore: 'rso' }, { tipo: 'accordo', valore: 'Sol' },
  ])
  equal(song.warnings.some((warning) => warning.includes('stimata')), true)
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
  deepStrictEqual(song.contenuto[0].righe[0].filter((part) => part.tipo === 'accordo').map((part) => part.valore),
    ['LA', 'LA2', 'LA4', 'LA'])
  equal(song.contenuto[0].righe[0].filter((part) => part.tipo === 'testo').map((part) => part.valore).join(''), 'Verso')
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

test('riconosce la soglia dell’80% senza perdere token dubbi e supporta il minore con trattino', () => {
  const [song] = detectSongs([{ lines: [
    'CANTO DI PROVA', 'RE7 MI- Fa# DO? SOL', 'primo verso',
    'RE MI parole SOL dubbio', 'secondo verso',
  ] }], 'canto.pdf')
  deepStrictEqual(song.contenuto[0].righe[0].filter((part) => part.tipo === 'accordo').map((part) => part.valore),
    ['RE7', 'MI-', 'Fa#', 'SOL'])
  equal(song.contenuto[0].righe[0].map((part) => part.valore).join(''), 'RE7 MI- Fa# DO? SOL')
  equal(song.contenuto[0].righe[2][0].tipo, 'testo')
  equal(song.warnings.some((warning) => warning.includes('non riconosciuti')), true)
})

test('non associa accordi attraverso colonne o pagine e mantiene un avviso', () => {
  const fragment = (text, x, y) => ({ text, x, y, width: text.length * 5, height: 10 })
  const pages = [{
    lines: ['TITOLO', 'DO SOL', 'primo verso'],
    layout: [
      { column: 0, fragments: [fragment('TITOLO', 10, 100)] },
      { column: 0, fragments: [fragment('DO SOL', 10, 80)] },
      { column: 1, fragments: [fragment('primo verso', 150, 70)] },
    ],
  }, {
    lines: ['altro verso'],
    layout: [{ column: 0, fragments: [fragment('altro verso', 10, 100)] }],
  }]
  const [song] = detectSongs(pages, 'canto.pdf')
  deepStrictEqual(song.contenuto[0].righe[0], [{ tipo: 'accordo', valore: 'DO SOL' }])
  equal(song.contenuto[0].righe[1][0].valore, 'primo verso')
  equal(song.warnings.some((warning) => warning.includes('Impossibile associare')), true)
})

test('associa gli accordi a versi maiuscoli senza trattarli come titoli', () => {
  const layout = [
    { fragments: [{ text: 'TITOLO', x: 10, y: 100, width: 40, height: 16 }] },
    { fragments: [{ text: 'Do Sol', x: 10, y: 80, width: 30, height: 8 }] },
    { fragments: [{ text: 'VERSO MAIUSCOLO', x: 10, y: 70, width: 80, height: 10 }] },
  ]
  const [song] = detectSongs([{ lines: ['TITOLO', 'Do Sol', 'VERSO MAIUSCOLO'], layout }], 'canto.pdf')
  equal(song.contenuto[0].righe.length, 1)
  equal(song.contenuto[0].righe[0].filter((part) => part.tipo === 'testo').map((part) => part.valore).join(''), 'VERSO MAIUSCOLO')
  deepStrictEqual(song.contenuto[0].righe[0].filter((part) => part.tipo === 'accordo').map((part) => part.valore), ['Do', 'Sol'])
})

test('associa un accordo con suffisso estratto in un frammento separato', () => {
  const layout = [
    { fragments: [{ text: 'TITOLO', x: 10, y: 100, width: 40, height: 16 }] },
    { fragments: [
      { text: 'RE', x: 10, y: 80, width: 10, height: 8 },
      { text: ' 7', x: 22, y: 80, width: 5, height: 8 },
      { text: 'SOL', x: 40, y: 80, width: 15, height: 8 },
    ] },
    { fragments: [{ text: 'verso sintetico', x: 10, y: 70, width: 75, height: 10 }] },
  ]
  const [song] = detectSongs([{ lines: ['TITOLO', 'RE7 SOL', 'verso sintetico'], layout }], 'canto.pdf')
  deepStrictEqual(song.contenuto[0].righe[0].filter((part) => part.tipo === 'accordo').map((part) => part.valore), ['RE7', 'SOL'])
})

test('riconosce SOL isolato e ricompone un suffisso numerico distante con avviso', () => {
  const fragment = (text, x, y, width) => ({ text, x, y, width, height: 11 })
  const layout = [
    { column: 0, text: 'TITOLO', fragments: [fragment('TITOLO', 10, 100, 40)] },
    { column: 0, text: 'SOL', fragments: [fragment('SOL', 10, 80, 20)] },
    { column: 0, text: 'Primo verso', fragments: [fragment('Primo verso', 10, 68, 80)] },
    { column: 0, text: 'RE 7 SOL', fragments: [fragment('RE', 10, 56, 13), fragment('7', 50, 56, 7), fragment('SOL', 96, 56, 20)] },
    { column: 0, text: 'Secondo verso', fragments: [fragment('Secondo verso', 10, 44, 90)] },
  ]
  const [song] = detectSongs([{ lines: layout.map((line) => line.text), layout }], 'canto.pdf')
  deepStrictEqual(song.contenuto[0].righe.map((row) => row.filter((part) => part.tipo === 'accordo').map((part) => part.valore)),
    [['SOL'], ['RE7', 'SOL']])
  equal(song.warnings.some((warning) => warning.includes('suffissi ricostruiti')), true)
  equal(song.warnings.some((warning) => warning.includes('Accordo isolato')), true)
})

test('separa accordi adiacenti con minore e conserva le parole con trattino', () => {
  const layout = [
    { column: 0, text: 'TITOLO', fragments: [{ text: 'TITOLO', x: 10, y: 100, width: 40 }] },
    { column: 0, text: 'SI-LA MI', fragments: [{ text: 'SI-LA', x: 10, y: 80, width: 30 }, { text: 'MI', x: 50, y: 80, width: 10 }] },
    { column: 0, text: 'verso sintetico', fragments: [{ text: 'verso sintetico', x: 10, y: 70, width: 70 }] },
    { column: 0, text: 'una parola-breve', fragments: [{ text: 'una parola-breve', x: 10, y: 50, width: 80 }] },
  ]
  const [song] = detectSongs([{ lines: layout.map((line) => line.text), layout }], 'canto.pdf')
  deepStrictEqual(song.contenuto[0].righe[0].filter((part) => part.tipo === 'accordo').map((part) => part.valore),
    ['SI-', 'LA', 'MI'])
  equal(song.contenuto[0].righe[1][0].valore, 'una parola-breve')
  equal(song.warnings.some((warning) => warning.includes('suffissi ricostruiti')), true)
})

test('non ricompone numeri separati in righe di testo', () => {
  const layout = [
    { text: 'TITOLO', fragments: [{ text: 'TITOLO', x: 10, y: 100, width: 40 }] },
    { text: 'La 7 casa', fragments: [{ text: 'La', x: 10, y: 80, width: 10 }, { text: '7', x: 30, y: 80, width: 5 }, { text: 'casa', x: 40, y: 80, width: 20 }] },
  ]
  const [song] = detectSongs([{ lines: layout.map((line) => line.text), layout }], 'canto.pdf')
  equal(song.contenuto[0].righe[0][0].valore, 'La 7 casa')
})
