import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { bookletUrl, createBookletQr } from './qrCode.js'

test('genera un PNG per il collegamento diretto nella sottocartella', async () => {
  const url = bookletUrl('https://example.test/progetto/?token=privato#/archivio', 'abc')
  assert.equal(url, 'https://example.test/progetto/#/libretto/abc')
  assert.match(await createBookletQr(url, 'abc'), /^data:image\/png;base64,/)
  assert.throws(() => createBookletQr('indirizzo non valido', 'abc'))
})
