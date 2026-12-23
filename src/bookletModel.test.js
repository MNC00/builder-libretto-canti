import { test } from 'node:test'
import { deepStrictEqual, throws } from 'node:assert'
import { createBookletModel } from './bookletModel.js'

test('mantiene ordine e versioni e ordina alfabeticamente senza cambiare i numeri', () => {
  const booklet = { libretto_canti: [
    { id: 'b', posizione: 2, versione: 'solo_testo', canti_solo_testo: { titolo: 'Alba', contenuto: ['solo'] } },
    { id: 'a', posizione: 1, versione: 'con_accordi', canti_solo_testo: { titolo: 'Zeta', contenuto: ['solo'], canti_con_accordi: { contenuto: ['accordi'] } } },
  ] }
  const model = createBookletModel(booklet, true)
  deepStrictEqual(model.songs.map((item) => item.content), [['accordi'], ['solo']])
  deepStrictEqual(model.index.map((item) => item.number), [2, 1])
  deepStrictEqual(createBookletModel(booklet, false).songs[0].content, ['solo'])
})

test('segnala esplicitamente le versioni mancanti', () => {
  throws(() => createBookletModel({ libretto_canti: [{ posizione: 1, versione: 'con_accordi', canti_solo_testo: { titolo: 'Canto', contenuto: [] } }] }, true), /non è disponibile/)
})
