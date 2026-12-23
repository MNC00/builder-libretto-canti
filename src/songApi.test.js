import { test } from 'node:test'
import { deepStrictEqual, rejects } from 'node:assert'
import { deleteSongRecord, mergeSongRecords } from './songApi.js'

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

test('unisce solo dopo conferma del canto mantenuto', async () => {
  const calls = []
  await mergeSongRecords({ rpc: async (...args) => { calls.push(args); return { data: 'keep', error: null } } }, 'keep', 'discard')
  deepStrictEqual(calls, [['unisci_canti', { p_mantieni: 'keep', p_elimina: 'discard' }]])
  await rejects(() => mergeSongRecords({ rpc: async () => ({ data: null, error: null }) }, 'keep', 'discard'), /Nessuna unione confermata/)
  await rejects(() => mergeSongRecords({ rpc: async () => ({ error: new Error('rete') }) }, 'keep', 'discard'), /rete/)
})
