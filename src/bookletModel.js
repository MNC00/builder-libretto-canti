export function createBookletModel(booklet, showChords) {
  const songs = [...booklet.libretto_canti].sort((a, b) => a.posizione - b.posizione).map((entry) => {
    const song = entry.canti_solo_testo
    if (!song) throw new Error('Un canto del libretto non è disponibile.')
    const chords = showChords && entry.versione === 'con_accordi'
    const content = chords ? song.canti_con_accordi?.contenuto : song.contenuto
    if (!Array.isArray(content)) throw new Error(`La versione richiesta di ${song.titolo} non è disponibile.`)
    return { id: entry.id, number: entry.posizione, title: song.titolo, content, chords }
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
