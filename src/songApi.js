export async function deleteSongRecord(client, id) {
  const { data, error } = await client.rpc('elimina_canto', { p_id: id })
  if (error) throw error
  if (data !== id) {
    throw new Error('Nessuna eliminazione confermata. Aggiorna l’elenco e riprova.')
  }
}

export async function mergeSongRecords(client, keepId, discardId) {
  const { data, error } = await client.rpc('unisci_canti', { p_mantieni: keepId, p_elimina: discardId })
  if (error) throw error
  if (data !== keepId) throw new Error('Nessuna unione confermata. Aggiorna l’elenco e riprova.')
}
