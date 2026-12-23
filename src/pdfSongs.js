const chordPattern = /^(?:Do|Re|Mi|Fa|Sol|La|Si|[A-G])(?:#|b|♯|♭)?(?:m|-|maj|min|dim|aug|sus[24]?|add|[0-9])*(?:\/(?:(?:Do|Re|Mi|Fa|Sol|La|Si|[A-G])(?:#|b|♯|♭)?|maj[0-9]+))?$/iu
const bracketChordPattern = /\[([^\]\n]+)\]/gu

function isChord(value) {
  return chordPattern.test(value)
}

function chordLine(line) {
  const tokens = line.trim().match(/\S+/gu) ?? []
  return tokens.length > 0 && tokens.filter(isChord).length / tokens.length >= 0.8
}

function ambiguousChordLine(line, layout, next) {
  const tokens = line.trim().split(/\s+/u)
  if (tokens.length !== 1 || !/^(?:Do|Re|Mi|Fa|Sol|La|Si|[A-G])$/iu.test(tokens[0])) return false
  if (!layout || !next || !layout.fragments.length || !next.fragments?.length) return true
  if (tokens[0] === 'SOL' && layout.column === next.column && !next.breakBefore &&
      typeof next.text === 'string' && !chordLine(next.text)) return false
  const first = layout.fragments[0]
  const following = next.fragments[0]
  const smaller = first.height > 0 && following.height > 0 && first.height < following.height * 0.9
  const indented = first.x > following.x + 5
  return !(smaller || indented)
}

function normalizeChordTokens(line, layout) {
  if (!layout?.fragments?.length) return line
  const tokens = line.trim().split(/\s+/u)
  const expanded = tokens.flatMap((token) => {
    if (isChord(token)) return [token]
    const split = token.match(/^(.+?-)(.+)$/u)
    return split && isChord(split[1]) && isChord(split[2]) ? [split[1], split[2]] : [token]
  })
  if (expanded.filter(isChord).length < 2 ||
      expanded.some((token) => !isChord(token) && !/^\d+$/u.test(token))) return line
  const result = []
  let changed = expanded.length !== tokens.length
  for (const token of expanded) {
    if (/^\d+$/u.test(token) && result.length && isChord(result.at(-1)) && isChord(result.at(-1) + token)) {
      result[result.length - 1] += token
      changed = true
    } else {
      result.push(token)
    }
  }
  return changed ? result.join(' ') : line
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
    let value = fragment.text
    if (previous) {
      const gap = fragment.x - (previous.x + previous.width)
      const suffix = /(?:^|\s)(?:do|re|mi|fa|sol|la|si|[a-g])[#b]?(?:m|-)?$/iu.test(result) &&
        /^\s*\d/u.test(value) && gap <= Math.max(4, (fragment.height || 10) * 0.6)
      if (suffix) value = value.trimStart()
      if (!suffix && gap > 1.5 && !/\s$/u.test(result) && !/^\s/u.test(value)) {
        result += ' '.repeat(Math.min(40, Math.max(1, Math.round(gap / spaceWidth))))
      }
    }
    result += value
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
  if (chordLine(text)) {
    const tokens = text.match(/\S+|\s+/gu) ?? []
    if (tokens.filter((token) => /\S/u.test(token)).every(isChord)) return [{ tipo: 'accordo', valore: text }]
    return tokens.map((token) => ({ tipo: isChord(token) ? 'accordo' : 'testo', valore: token }))
  }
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

function characterPositions(text, layout) {
  const positions = []
  let cursor = 0
  let uncertain = false
  for (const fragment of layout.fragments) {
    const characters = Array.from(fragment.text)
    if (!fragment.width) uncertain = true
    for (let i = 0; i < characters.length; i += 1) {
      const character = characters[i]
      if (/\s/u.test(character) && text[cursor] !== character) continue
      const index = text.indexOf(character, cursor)
      if (index < 0) {
        if (!/\s/u.test(character)) uncertain = true
        continue
      }
      positions.push({ index, x: fragment.x + (fragment.width || 0) * i / characters.length })
      cursor = index + character.length
    }
    if (characters.length > 1) uncertain = true
  }
  const last = layout.fragments.at(-1)
  if (last) positions.push({ index: text.length, x: last.x + (last.width || 0) })
  return { positions, uncertain }
}

function alignedChordParts(chords, chordLayout, lyrics, lyricLayout) {
  const chordTokens = [...chords.matchAll(/\S+/gu)]
  if (!chordTokens.length || chordTokens.some((token) => !isChord(token[0])) ||
      bracketChordPattern.test(lyrics)) {
    bracketChordPattern.lastIndex = 0
    return null
  }
  bracketChordPattern.lastIndex = 0
  const chordPositions = characterPositions(chords, chordLayout)
  const lyricPositions = characterPositions(lyrics, lyricLayout)
  if (!chordPositions.positions.length || !lyricPositions.positions.length) return null
  const insertions = []
  for (const token of chordTokens) {
    const coordinate = chordPositions.positions.find((position) => position.index === token.index)
    if (!coordinate) return null
    const closest = lyricPositions.positions.reduce((best, position) =>
      Math.abs(position.x - coordinate.x) < Math.abs(best.x - coordinate.x) ? position : best)
    insertions.push({ index: closest.index, value: token[0] })
  }
  insertions.sort((a, b) => a.index - b.index)
  const parts = []
  let cursor = 0
  for (const insertion of insertions) {
    if (insertion.index > cursor) parts.push({ tipo: 'testo', valore: lyrics.slice(cursor, insertion.index) })
    parts.push({ tipo: 'accordo', valore: insertion.value })
    cursor = insertion.index
  }
  if (cursor < lyrics.length) parts.push({ tipo: 'testo', valore: lyrics.slice(cursor) })
  return { parts, uncertain: chordPositions.uncertain || lyricPositions.uncertain }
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
      const originalLine = page.lines[index]
      const layout = page.layout?.[index]
      const line = normalizeChordTokens(originalLine, layout)
      if (!line.trim()) continue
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
      if (line !== originalLine) {
        const warning = 'Accordi o suffissi ricostruiti automaticamente: controlla la notazione.'
        if (!current.warnings.includes(warning)) current.warnings.push(warning)
      }
      if (line.trim() === 'SOL' && !ambiguous) {
        const warning = 'Accordo isolato individuato automaticamente: controlla che non sia testo.'
        if (!current.warnings.includes(warning)) current.warnings.push(warning)
      }
      if (title && (!credible || mode === 'single')) {
        const warning = 'Possibile titolo o testo in maiuscolo: controlla la suddivisione.'
        if (!current.warnings.includes(warning)) current.warnings.push(warning)
      }
      if (ambiguous) {
        const warning = 'Alcune parole potrebbero essere accordi: controlla prima di importare.'
        if (!current.warnings.includes(warning)) current.warnings.push(warning)
      }
      if (chordLine(line) && line.trim().split(/\s+/u).some((token) => !isChord(token))) {
        const warning = 'La riga degli accordi contiene elementi non riconosciuti: controlla il testo.'
        if (!current.warnings.includes(warning)) current.warnings.push(warning)
      }
      if (layout?.breakBefore && current.contenuto.at(-1).righe.length) current.contenuto.push({ tipo: 'strofa', righe: [] })
      const nextLine = page.lines[index + 1]
      const nextSize = next?.fragments?.reduce((largest, part) => Math.max(largest, part.height || 0), 0) ?? 0
      const nextIsTitle = nextLine && titleOf(nextLine) &&
        (/^\s*\d+(?:[.)-]\s*|\s+)\S/u.test(nextLine) || (size > 0 && nextSize > size * 1.6))
      const aligned = !ambiguous && chordLine(line) && nextLine && next &&
        layout?.fragments?.length && next.fragments?.length &&
        layout.column === next.column && !next.breakBefore &&
        !chordLine(nextLine) && !nextIsTitle
        ? alignedChordParts(line, layout, nextLine, next) : null
      if (aligned) {
        current.contenuto.at(-1).righe.push(aligned.parts)
        current.accordi = true
        if (aligned.uncertain) {
          const warning = 'Posizione degli accordi stimata dalle coordinate: controlla l’allineamento.'
          if (!current.warnings.includes(warning)) current.warnings.push(warning)
        }
        index += 1
        continue
      }
      if (!ambiguous && chordLine(line) && layout?.fragments?.length) {
        const warning = 'Impossibile associare con certezza alcuni accordi al verso: controlla la riga.'
        if (!current.warnings.includes(warning)) current.warnings.push(warning)
      }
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
