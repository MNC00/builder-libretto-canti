import { test } from 'node:test'
import { deepStrictEqual, equal, rejects } from 'node:assert'
import { fetchAllPages, matchesTitle } from './catalog.js'

test('cerca i titoli senza distinguere maiuscole e accenti', () => {
  equal(matchesTitle('Felicità', ' FELICITA '), true)
  equal(matchesTitle('Felicità', 'altro'), false)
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
