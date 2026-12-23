export async function deleteSongRecord(client, id) {
  const { data, error } = await client.rpc('elimina_canto', { p_id: id })
  if (error) throw error
  if (data !== id) {
    throw new Error('Nessuna eliminazione confermata. Aggiorna l’elenco e riprova.')
  }
}
