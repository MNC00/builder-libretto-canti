import { test } from 'node:test'
import { deepStrictEqual, rejects } from 'node:assert'
import { deleteBookletRecord } from './bookletApi.js'

function clientWith(result, calls) {
  return {
    async rpc(name, args) {
      calls.push([name, args])
      return result
    },
  }
}

test('elimina solo il libretto richiesto e richiede conferma del server', async () => {
  const calls = []
  await deleteBookletRecord(clientWith({ data: 'booklet-1', error: null }, calls), 'booklet-1')
  deepStrictEqual(calls, [['elimina_libretto', { p_id: 'booklet-1' }]])
})

test('non considera riuscita una cancellazione vuota, diversa o fallita', async () => {
  for (const data of [[], 'other', null]) {
    await rejects(() => deleteBookletRecord(clientWith({ data, error: null }, []), 'booklet-1'), /Nessuna eliminazione confermata/)
  }
  await rejects(() => deleteBookletRecord(clientWith({ data: null, error: new Error('rete') }, []), 'booklet-1'), /rete/)
})
