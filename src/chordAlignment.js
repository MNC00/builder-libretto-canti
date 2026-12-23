export function readAlignment(line) {
  const characters = []
  const chords = []
  for (const part of line) {
    if (part.tipo === 'testo') characters.push(...Array.from(part.valore))
    else if (part.tipo === 'accordo') chords.push({ position: characters.length, value: part.valore })
    else throw new Error('Frammento non valido.')
  }
  return { characters, chords, legacy: chords.length > 0 && characters.length === 0 }
}

export function writeAlignment(characters, chords) {
  if (!Array.isArray(characters) || !Array.isArray(chords)) throw new Error('Allineamento non valido.')
  const parts = []
  const ordered = chords.map((chord, index) => ({ ...chord, index })).sort((a, b) => a.position - b.position || a.index - b.index)
  let cursor = 0
  for (const chord of ordered) {
    if (!Number.isInteger(chord.position) || chord.position < 0 || chord.position > characters.length ||
        typeof chord.value !== 'string' || !chord.value.trim() || /[\r\n]/u.test(chord.value)) {
      throw new Error('Accordo non valido.')
    }
    if (chord.position > cursor) parts.push({ tipo: 'testo', valore: characters.slice(cursor, chord.position).join('') })
    parts.push({ tipo: 'accordo', valore: chord.value })
    cursor = chord.position
  }
  if (cursor < characters.length) parts.push({ tipo: 'testo', valore: characters.slice(cursor).join('') })
  return parts.length ? parts : [{ tipo: 'testo', valore: '' }]
}

export function moveChord(alignment, index, delta) {
  const chord = alignment.chords[index]
  if (!chord || ![-1, 1].includes(delta)) throw new Error('Spostamento non valido.')
  return alignment.chords.map((item, current) => current === index
    ? { ...item, position: Math.max(0, Math.min(alignment.characters.length, item.position + delta)) }
    : item)
}
