export function copyBookletPayload(booklet) {
  return {
    titolo_riga_1: `Copia di ${booklet.titolo_riga_1}`,
    titolo_riga_2: booklet.titolo_riga_2,
    intestazione: booklet.intestazione,
    nome_gruppo: booklet.nome_gruppo,
    pubblicato: false,
    modalita: booklet.modalita,
    canti: [...booklet.libretto_canti].sort((a, b) => a.posizione - b.posizione)
      .map((entry) => ({ id: entry.canto_id, versione: entry.versione, momento: entry.momento ?? null })),
  }
}

export function bookletSongOptions(catalog, mode) {
  return catalog.flatMap((song) => {
    const options = []
    if (mode !== 'musicisti') options.push({ id: song.id, titolo: song.titolo, versione: 'solo_testo' })
    if (mode !== 'solo_testo' && song.canti_con_accordi) options.push({ id: song.id, titolo: song.titolo, versione: 'con_accordi' })
    return options
  })
}

export function convertBookletSongs(songs, catalog, mode) {
  if (mode === 'misto') return { songs, removed: [] }
  const withChords = new Set(catalog.filter((song) => song.canti_con_accordi).map((song) => song.id))
  const removed = mode === 'musicisti' ? songs.filter((song) => !withChords.has(song.id)) : []
  return {
    songs: songs.filter((song) => !removed.includes(song)).map((song) => ({
      ...song, versione: mode === 'musicisti' ? 'con_accordi' : 'solo_testo',
    })),
    removed,
  }
}

export function createBookletModel(booklet, showChords) {
  const songs = [...booklet.libretto_canti].sort((a, b) => a.posizione - b.posizione).map((entry) => {
    const song = entry.canti_solo_testo
    if (!song) throw new Error('Un canto del libretto non è disponibile.')
    const mode = booklet.modalita ?? (booklet.per_musicisti == null ? 'misto' : booklet.per_musicisti ? 'musicisti' : 'solo_testo')
    const enabled = mode === 'musicisti' || (mode === 'misto' && entry.versione === 'con_accordi')
    const chords = showChords && enabled && Boolean(song.canti_con_accordi)
    const content = chords ? song.canti_con_accordi?.contenuto : song.contenuto
    if (!Array.isArray(content)) throw new Error(`La versione richiesta di ${song.titolo} non è disponibile.`)
    return { id: entry.id, number: entry.posizione, title: song.titolo, moment: entry.momento ?? '', content, chords }
  })
  return {
    title1: booklet.titolo_riga_1,
    title2: booklet.titolo_riga_2,
    heading: booklet.intestazione,
    group: booklet.nome_gruppo,
    songs,
    index: [...songs].sort((a, b) => a.title.localeCompare(b.title, 'it', { sensitivity: 'base' }) || a.number - b.number),
  }
}
