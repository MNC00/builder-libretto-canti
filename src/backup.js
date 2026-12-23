import { fetchAllPages } from './catalog.js'

export async function collectBackup(client) {
  const tables = [
    ['canti_solo_testo', 'id'],
    ['canti_con_accordi', 'canto_id'],
    ['libretti', 'id'],
    ['libretto_canti', 'id'],
  ]
  const entries = await Promise.all(tables.map(async ([name, key]) => [
    name,
    await fetchAllPages((from, to) => client.from(name).select('*', { count: 'exact' }).order(key).range(from, to)),
  ]))
  return { formato: 1, esportato_il: new Date().toISOString(), ...Object.fromEntries(entries) }
}

export async function downloadBackup(client) {
  const data = await collectBackup(client)
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'backup-archivio-canti.json'
  try {
    document.body.append(link)
    link.click()
  } finally {
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  }
}
