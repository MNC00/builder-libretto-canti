const chordPattern = /^(?:Do|Re|Mi|Fa|Sol|La|Si|[A-G])(?:#|b|♯|♭)?(?:m|maj|min|dim|aug|sus[24]?|add|[0-9])*(?:\/(?:(?:Do|Re|Mi|Fa|Sol|La|Si|[A-G])(?:#|b|♯|♭)?|maj[0-9]+))?$/iu
const bracketChordPattern = /\[([^\]\n]+)\]/gu

function isChord(value) {
  return chordPattern.test(value)
}

function chordLine(line) {
  const tokens = line.trim().split(/\s+/u)
  return tokens.length > 0 && tokens.every(isChord)
}

function ambiguousChordLine(line, layout, next) {
  const tokens = line.trim().split(/\s+/u)
  if (tokens.length !== 1 || !/^(?:Do|Re|Mi|Fa|Sol|La|Si|[A-G])$/iu.test(tokens[0])) return false
  if (!layout || !next || !layout.fragments.length || !next.fragments?.length) return true
  const first = layout.fragments[0]
  const following = next.fragments[0]
  const smaller = first.height > 0 && following.height > 0 && first.height < following.height * 0.9
  const indented = first.x > following.x + 5
  return !(smaller || indented)
}

function positionedChordLine(line, layout, next) {
  if (!layout?.fragments?.length) return line
  const fragments = layout.fragments.filter((fragment) => fragment.text.trim())
  if (!fragments.length) return line
  const fontHeight = fragments.find((fragment) => fragment.height > 0)?.height ?? 10
  const spaceWidth = Math.max(2, fontHeight * 0.5)
  const left = next?.fragments?.[0]?.x ?? fragments[0].x
  let result = ' '.repeat(Math.min(40, Math.max(0, Math.round((fragments[0].x - left) / spaceWidth))))
  let previous = null
  for (const fragment of fragments) {
    if (previous) {
      const gap = fragment.x - (previous.x + previous.width)
      if (gap > 1.5 && !/\s$/u.test(result) && !/^\s/u.test(fragment.text)) {
        result += ' '.repeat(Math.min(40, Math.max(1, Math.round(gap / spaceWidth))))
      }
    }
    result += fragment.text
    previous = fragment
  }
  return result
}

function titleOf(line) {
  const text = line.trim()
  const numbered = text.match(/^\d+(?:[.)-]\s*|\s+)(\S.*)$/u)
  if (numbered && /\p{L}/u.test(numbered[1])) return numbered[1].trim()
  if (text.length < 3 || text.length > 100 || !/\p{L}{3}/u.test(text)) return null
  if (chordLine(text) || /^(RIT\.?|RITORNELLO|STROFA|BRIDGE)$/iu.test(text)) return null
  return text === text.toLocaleUpperCase('it-IT') && !/[.!?;:]$/u.test(text) ? text : null
}

function comparableTitle(value) {
  return value.replace(/^\s*\d+[.)-]\s*/u, '').trim().toLocaleLowerCase('it-IT')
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

export function detectSongs(pages, fileName, { mode = 'booklet' } = {}) {
  const songs = []
  let current = null
  const fallback = fileName.replace(/\.pdf$/iu, '') || 'Canto senza titolo'

  function start(title) {
    if (current) songs.push(current)
    current = { titolo: title, contenuto: [{ tipo: 'strofa', righe: [] }], accordi: false, warnings: [] }
  }

  for (const page of pages) {
    if (page.error) continue
    const sizes = page.layout?.flatMap((line) => line.fragments.map((part) => part.height).filter((height) => height > 0)).sort((a, b) => a - b) ?? []
    const bodySize = sizes[Math.floor(sizes.length / 2)]
    for (let index = 0; index < page.lines.length; index += 1) {
      const line = page.lines[index]
      if (!line.trim()) continue
      const layout = page.layout?.[index]
      const next = page.layout?.[index + 1]
      const ambiguous = chordLine(line) && ambiguousChordLine(line, layout, next)
      const size = layout?.fragments.reduce((largest, part) => Math.max(largest, part.height || 0), 0)
      const prominent = bodySize && size > bodySize * 1.15
      const standardTitle = chordLine(line) ? null : titleOf(line)
      const initialTitle = !standardTitle && mode === 'single' && !current && index === 0 && layout && !chordLine(line) &&
        /\p{L}{3}/u.test(line) && line.trim().length <= 100 &&
        (prominent || comparableTitle(line) === comparableTitle(fallback))
      const title = standardTitle || (initialTitle ? line.trim() : null)
      const numbered = /^\s*\d+(?:[.)-]\s*|\s+)\S/u.test(line)
      const upper = line.trim() === line.trim().toLocaleUpperCase('it-IT')
      const credible = !layout || prominent || (!current && index === 0) || (numbered && (upper || layout.breakBefore))
      if (title && credible && (mode !== 'single' || !current)) {
        start(title)
        if (initialTitle) current.warnings.push('Titolo individuato automaticamente: verifica che sia corretto.')
        continue
      }
      if (!current) {
        start(fallback)
        current.warnings.push('Titolo ricavato dal nome del file: verifica titolo e testo.')
      }
      if (title && (!credible || mode === 'single')) {
        const warning = 'Possibile titolo o testo in maiuscolo: controlla la suddivisione.'
        if (!current.warnings.includes(warning)) current.warnings.push(warning)
      }
      if (ambiguous) {
        const warning = 'Alcune parole potrebbero essere accordi: controlla prima di importare.'
        if (!current.warnings.includes(warning)) current.warnings.push(warning)
      }
      if (layout?.breakBefore && current.contenuto.at(-1).righe.length) current.contenuto.push({ tipo: 'strofa', righe: [] })
      const parts = ambiguous
        ? [{ tipo: 'testo', valore: line }]
        : parseLine(chordLine(line) ? positionedChordLine(line, layout, next) : line)
      current.contenuto.at(-1).righe.push(parts)
      current.accordi ||= parts.some((part) => part.tipo === 'accordo')
    }
  }
  if (current) songs.push(current)
  return songs
}
