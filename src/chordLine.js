export function parseChordLine(line) {
  const parts = typeof line === 'string' ? [{ tipo: 'testo', valore: line }] : line
  const characters = []
  const chords = []
  let text = ''

  function flush() {
    const input = Array.from(text)
    for (let index = 0; index < input.length; index += 1) {
      if (input[index] === '\\' && ['[', ']', '\\'].includes(input[index + 1])) {
        characters.push(input[index + 1])
        index += 1
      } else if (input[index] === '[') {
        const end = input.indexOf(']', index + 1)
        if (end > index + 1 && !input.slice(index + 1, end).includes('[')) {
          chords.push({ position: characters.length, value: input.slice(index + 1, end).join('') })
          index = end
        } else {
          characters.push(input[index])
        }
      } else {
        characters.push(input[index])
      }
    }
    text = ''
  }

  for (const part of parts) {
    if (part.tipo === 'accordo') {
      flush()
      chords.push({ position: characters.length, value: part.valore })
    } else {
      text += part.valore
    }
  }
  flush()
  return { characters, chords }
}

export function chordSegments(characters, chords) {
  const positions = new Map()
  for (const chord of chords) {
    const values = positions.get(chord.position) ?? []
    values.push(chord.value)
    positions.set(chord.position, values)
  }
  const segments = []
  for (let index = 0; index < characters.length;) {
    const start = index
    const space = /\s/u.test(characters[index])
    index += 1
    while (index < characters.length && index - start < 12 && !positions.has(index) &&
      /\s/u.test(characters[index]) === space) index += 1
    segments.push({ text: characters.slice(start, index).join(''), chord: positions.get(start)?.join(' ') ?? '' })
  }
  if (positions.has(characters.length)) segments.push({ text: '', chord: positions.get(characters.length).join(' ') })
  return segments
}
