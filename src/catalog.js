export function matchesTitle(title, search) {
  const normalize = (value) => value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('it-IT')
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
