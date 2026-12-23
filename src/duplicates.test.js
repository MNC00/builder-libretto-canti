import { test } from 'node:test'
import { equal } from 'node:assert'
import { similarTitles } from './duplicates.js'

test('riconosce differenze di accenti, punteggiatura e piccoli errori', () => {
  equal(similarTitles('Città di pace', 'citta di pace!'), true)
  equal(similarTitles('Canto della pace', 'Canto della paze'), true)
  equal(similarTitles('Canto della pace', 'Gioia nel cuore'), false)
  equal(similarTitles('', ''), false)
})
