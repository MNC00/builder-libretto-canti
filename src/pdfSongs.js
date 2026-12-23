const chordPattern = /^(?:Do|Re|Mi|Fa|Sol|La|Si|[A-G])(?:#|b)?(?:m|maj|min|dim|aug|sus[24]?|[0-9])*$/u
const bracketChordPattern = /\[([^\]\n]+)\]/gu

function isChord(value) {
  return chordPattern.test(value)
}

function chordLine(line) {
  const tokens = line.trim().split(/\s+/u)
  return tokens.length > 0 && tokens.every(isChord)
}

function titleOf(line) {
  const text = line.trim()
  const numbered = text.match(/^\d+(?:[.)-]\s*|\s+)(\S.*)$/u)
  if (numbered && /\p{L}/u.test(numbered[1])) return numbered[1].trim()
  if (text.length < 3 || text.length > 100 || !/\p{L}{3}/u.test(text)) return null
  if (chordLine(text) || /^(RIT\.?|RITORNELLO|STROFA|BRIDGE)$/iu.test(text)) return null
  return text === text.toLocaleUpperCase('it-IT') && !/[.!?;:]$/u.test(text) ? text : null
}

function parseLine(text) {
  if (chordLine(text)) return [{ tipo: 'accordo', valore: text }]
  const fragments = []
  let position = 0
  for (const match of text.matchAll(bracketChordPattern)) {
    if (!isChord(match[1])) continue
    if (match.index > position) fragments.push({ tipo: 'testo', valore: text.slice(position, match.index) })
    fragments.push({ tipo: 'accordo', valore: match[1] })
    position = match.index + match[0].length
  }
  if (position < text.length || fragments.length === 0) fragments.push({ tipo: 'testo', valore: text.slice(position) })
  return fragments
}

export function detectSongs(pages, fileName) {
  const songs = []
  let current = null
  const fallback = fileName.replace(/\.pdf$/iu, '') || 'Canto senza titolo'

  function start(title) {
    if (current) songs.push(current)
    current = { titolo: title, contenuto: [{ tipo: 'strofa', righe: [] }], accordi: false }
  }

  for (const page of pages) {
    if (page.error) continue
    for (const line of page.lines) {
      if (!line.trim()) continue
      const title = titleOf(line)
      if (title) {
        start(title)
        continue
      }
      if (!current) start(fallback)
      const parts = parseLine(line)
      current.contenuto[0].righe.push(parts)
      current.accordi ||= parts.some((part) => part.tipo === 'accordo')
    }
  }
  if (current) songs.push(current)
  return songs
}
