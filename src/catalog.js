import { parseChordLine } from './chordLine.js'

const normalize = (value) => value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('it-IT')

export function matchesTitle(title, search) {
  return normalize(title).includes(normalize(search.trim()))
}

export async function fetchAllPages(fetchPage) {
  const rows = []
  let total
  do {
    const { data, error, count } = await fetchPage(rows.length, rows.length + 499)
    if (error) throw error
    if (!Array.isArray(data) || !Number.isInteger(count) || count < 0) {
      throw new Error('Impossibile verificare il numero di risultati disponibili.')
    }
    if (data.length === 0 && rows.length < count) {
      throw new Error('Impossibile caricare tutti i risultati disponibili.')
    }
    rows.push(...data)
    total = count
  } while (rows.length < total)
  return rows
}

export async function fetchCatalog(client, publicOnly = false) {
  const [songs, uses] = await Promise.all([
    fetchAllPages((from, to) => client.from('canti_solo_testo')
      .select('id,titolo,contenuto,created_at,canti_con_accordi(contenuto)', { count: 'exact' })
      .order('id').range(from, to)),
    fetchAllPages((from, to) => {
      let query = client.from('libretto_canti')
        .select(publicOnly ? 'id,canto_id,libretto_id,libretti!inner(pubblicato)' : 'id,canto_id,libretto_id', { count: 'exact' })
      if (publicOnly) query = query.eq('libretti.pubblicato', true)
      return query.order('id').range(from, to)
    }),
  ])
  const booklets = new Map()
  for (const use of uses) {
    if (!booklets.has(use.canto_id)) booklets.set(use.canto_id, new Set())
    booklets.get(use.canto_id).add(use.libretto_id)
  }
  return songs.map((song) => ({ ...song, usageCount: booklets.get(song.id)?.size ?? 0 }))
}

export function songText(content) {
  return content.flatMap((section) => section.righe.map((line) => parseChordLine(line).characters.join(''))).join(' ')
}

export function catalogResults(songs, { search = '', type = 'all', letter = '', sort = 'title' } = {}) {
  const term = normalize(search.trim())
  const searched = songs.flatMap((song) => {
    const text = songText(song.contenuto)
    const titleMatch = normalize(song.titolo).includes(term)
    const textIndex = normalize(text).indexOf(term)
    if (!titleMatch && textIndex < 0) return []
    const excerpt = term && !titleMatch ? `${textIndex > 35 ? '…' : ''}${text.slice(Math.max(0, textIndex - 35), textIndex + term.length + 45)}${textIndex + term.length + 45 < text.length ? '…' : ''}` : ''
    return [{ ...song, excerpt }]
  })
  const counts = {
    all: searched.length,
    chords: searched.filter((song) => song.canti_con_accordi).length,
    text: searched.filter((song) => !song.canti_con_accordi).length,
    unused: searched.filter((song) => song.usageCount === 0).length,
  }
  const typed = searched.filter((song) => type === 'all' ||
    (type === 'chords' && song.canti_con_accordi) ||
    (type === 'text' && !song.canti_con_accordi) ||
    (type === 'unused' && song.usageCount === 0))
  const initial = (song) => normalize(song.titolo.trim()).charAt(0).toUpperCase()
  const letters = new Set(typed.map(initial))
  const items = typed.filter((song) => !letter || initial(song) === letter)
  items.sort((a, b) => {
    const titleOrder = a.titolo.localeCompare(b.titolo, 'it', { sensitivity: 'base' }) || a.id.localeCompare(b.id)
    if (sort === 'recent') return b.created_at.localeCompare(a.created_at) || titleOrder
    if (sort === 'used') return b.usageCount - a.usageCount || titleOrder
    return titleOrder
  })
  return { items, counts, letters }
}
