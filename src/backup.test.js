import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { collectBackup } from './backup.js'

test('esporta tutte le pagine e segnala errori senza dati parziali', async () => {
  const tables = {
    canti_solo_testo: [{ id: 'a' }, { id: 'b' }],
    canti_con_accordi: [{ canto_id: 'a' }],
    libretti: [{ id: 'draft', pubblicato: false }],
    libretto_canti: [{ id: 'row', momento: 'Ingresso' }],
  }
  const client = { from(name) {
    return {
      select() { return this },
      order() { return this },
      range(from) { return Promise.resolve({ data: tables[name].slice(from, from + 1), count: tables[name].length, error: null }) },
    }
  } }
  const backup = await collectBackup(client)
  for (const [name, rows] of Object.entries(tables)) assert.deepEqual(backup[name], rows)
  const failing = { from() { return { select() { return this }, order() { return this }, range() { return Promise.resolve({ error: new Error('rete') }) } } } }
  await assert.rejects(() => collectBackup(failing), /rete/)
})
