import { test } from 'node:test'
import { deepStrictEqual, equal, rejects } from 'node:assert'
import { catalogResults, fetchAllPages, fetchCatalog, matchesTitle, songText } from './catalog.js'

test('cerca i titoli senza distinguere maiuscole e accenti', () => {
  equal(matchesTitle('Felicità', ' FELICITA '), true)
  equal(matchesTitle('Felicità', 'altro'), false)
})

test('filtra testo, tag, iniziali, accordi e utilizzo distinto', () => {
  const content = [{ righe: [[{ tipo: 'accordo', valore: 'DO' }, { tipo: 'testo', valore: 'Santa [SOL]Maria' }]] }]
  const songs = [
    { id: 'a', titolo: 'Édera', contenuto: content, created_at: '2026-01-01', canti_con_accordi: {}, usageCount: 2 },
    { id: 'b', titolo: 'Alba', contenuto: content, created_at: '2026-02-01', canti_con_accordi: null, usageCount: 0 },
  ]
  equal(songText(content), 'Santa Maria')
  const results = catalogResults(songs, { search: 'maria', type: 'unused' })
  equal(results.items[0].id, 'b')
  equal(results.items[0].excerpt.includes('Maria'), true)
  deepStrictEqual(results.counts, { all: 2, chords: 1, text: 1, unused: 1 })
  equal(results.letters.has('A'), true)
  equal(catalogResults(songs, { search: 'sol' }).items.length, 0)
  equal(catalogResults(songs, { letter: 'E' }).items[0].id, 'a')
  equal(catalogResults(songs, { sort: 'recent' }).items[0].id, 'b')
  equal(catalogResults(songs, { sort: 'used' }).items[0].id, 'a')
})

test('carica tutte le occorrenze e limita esplicitamente ai pubblicati in pubblico', async () => {
  const calls = []
  const sources = {
    canti_solo_testo: [{ id: 'a', titolo: 'A', contenuto: [], created_at: '', canti_con_accordi: null }],
    libretto_canti: [{ id: '1', canto_id: 'a', libretto_id: 'x' }, { id: '2', canto_id: 'a', libretto_id: 'x' }, { id: '3', canto_id: 'a', libretto_id: 'y' }],
  }
  const client = { from(table) {
    const query = {
      select(columns) { calls.push([table, columns]); return this },
      eq(column, value) { calls.push([column, value]); return this },
      order() { return this },
      range(from) { return Promise.resolve({ data: sources[table].slice(from, from + 1), count: sources[table].length, error: null }) },
    }
    return query
  } }
  const rows = await fetchCatalog(client, true)
  equal(rows[0].usageCount, 2)
  equal(calls.some(([column, value]) => column === 'libretti.pubblicato' && value === true), true)
})

test('carica tutte le pagine anche quando il server ne limita la dimensione', async () => {
  const source = Array.from({ length: 1203 }, (_, id) => ({ id }))
  const result = await fetchAllPages(async (from) => ({
    data: source.slice(from, from + 300), count: source.length, error: null,
  }))
  deepStrictEqual(result, source)
})

test('non presenta risultati incompleti come un caricamento riuscito', async () => {
  await rejects(() => fetchAllPages(async () => ({ data: [], count: 2, error: null })), /tutti i risultati/)
  await rejects(() => fetchAllPages(async () => ({ data: [], count: null, error: null })), /numero di risultati/)
  await rejects(() => fetchAllPages(async (from) => from === 0
    ? { data: [{ id: 1 }], count: 2, error: null }
    : { data: null, count: null, error: new Error('pagina non disponibile') }), /pagina non disponibile/)
})
