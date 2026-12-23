import { test } from 'node:test'
import { deepStrictEqual, rejects } from 'node:assert'
import { deleteSongRecord } from './songApi.js'

test('elimina il canto richiesto solo con conferma del server', async () => {
  const calls = []
  const client = { rpc: async (...args) => { calls.push(args); return { data: 'song-1', error: null } } }
  await deleteSongRecord(client, 'song-1')
  deepStrictEqual(calls, [['elimina_canto', { p_id: 'song-1' }]])
  for (const data of [null, 'other']) {
    await rejects(() => deleteSongRecord({ rpc: async () => ({ data, error: null }) }, 'song-1'), /Nessuna eliminazione confermata/)
  }
  await rejects(() => deleteSongRecord({ rpc: async () => ({ data: null, error: new Error('rete') }) }, 'song-1'), /rete/)
})
