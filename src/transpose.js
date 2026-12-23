const italian = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si']
const english = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
const pitches = [0, 2, 4, 5, 7, 9, 11]
const sharpEn = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const flatEn = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
const sharpIt = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si']
const flatIt = ['Do', 'Reb', 'Re', 'Mib', 'Mi', 'Fa', 'Solb', 'Sol', 'Lab', 'La', 'Sib', 'Si']
const chord = /^(Sol|Do|Re|Mi|Fa|La|Si|[A-G])([#b♯♭]?)([^/]*)(?:\/(Sol|Do|Re|Mi|Fa|La|Si|[A-G])([#b♯♭]?))?$/iu
const suffix = /^(?:maj|min|dim|aug|sus|add|no|m|Δ|ø|°|[0-9()+\-#b♯♭])*$/iu

function transposeNote(note, accidental, semitones) {
  const index = italian.findIndex((value) => value.toLowerCase() === note.toLowerCase())
  const isItalian = index >= 0
  const noteIndex = isItalian ? index : english.findIndex((value) => value.toLowerCase() === note.toLowerCase())
  const offset = accidental === '#' || accidental === '♯' ? 1 : accidental === 'b' || accidental === '♭' ? -1 : 0
  const pitch = ((pitches[noteIndex] + offset + semitones) % 12 + 12) % 12
  const flat = accidental === 'b' || accidental === '♭'
  let result = (isItalian ? (flat ? flatIt : sharpIt) : (flat ? flatEn : sharpEn))[pitch]
  if (note === note.toUpperCase()) result = result.length > 1 ? result.toUpperCase().replace(/B$/u, 'b') : result.toUpperCase()
  if (note === note.toLowerCase()) result = result.toLowerCase()
  if (accidental === '♯') result = result.replace('#', '♯')
  if (accidental === '♭') result = result.replace('b', '♭')
  return result
}

export function transposeChord(value, semitones) {
  if (!semitones) return value
  return value.replace(/\S+/gu, (token) => {
    const match = token.match(chord)
    if (!match || !suffix.test(match[3])) return token
    const root = transposeNote(match[1], match[2], semitones)
    const bass = match[4] ? `/${transposeNote(match[4], match[5], semitones)}` : ''
    return `${root}${match[3]}${bass}`
  })
}
