import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { transposeChord } from './transpose.js'

test('traspone radice e basso senza modificare suffissi o convenzioni', () => {
  assert.equal(transposeChord('DOm7/SOL', 1), 'DO#m7/SOL#')
  assert.equal(transposeChord('C#m7/G#', -1), 'Cm7/G')
  assert.equal(transposeChord('Bbmaj7/F', 2), 'Cmaj7/G')
  assert.equal(transposeChord('C', -1), 'B')
  assert.equal(transposeChord('Re♭/La♭', 1), 'Re/La')
  assert.equal(transposeChord('Do Sol7', 1), 'Do# Sol#7')
  assert.equal(transposeChord('DOm7/SOL', 0), 'DOm7/SOL')
  assert.equal(transposeChord('testo', 1), 'testo')
})
