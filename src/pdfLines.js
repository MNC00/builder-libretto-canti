export function extractPositionedLines(items) {
  const fragments = items.filter((item) => typeof item.str === 'string' && item.str &&
    Array.isArray(item.transform) && Number.isFinite(item.transform[4]) && Number.isFinite(item.transform[5]))
    .map((item) => ({
      text: item.str, x: item.transform[4], y: item.transform[5],
      width: Number.isFinite(item.width) ? item.width : 0, height: item.height,
    }))
    .sort((a, b) => b.y - a.y || a.x - b.x)
  const rows = []
  for (const fragment of fragments) {
    let row = rows.find((candidate) => Math.abs(candidate.y - fragment.y) <= 3)
    if (!row) {
      row = { y: fragment.y, fragments: [] }
      rows.push(row)
    }
    if (!row.fragments.some((other) => other.text === fragment.text &&
      Math.abs(other.x - fragment.x) < 1 && Math.abs(other.y - fragment.y) < 1 &&
      Math.abs(other.width - fragment.width) < 1)) row.fragments.push(fragment)
  }

  const gaps = []
  for (const row of rows) {
    row.fragments.sort((a, b) => a.x - b.x)
    for (let i = 1; i < row.fragments.length; i += 1) {
      const left = row.fragments.slice(0, i)
      const right = row.fragments.slice(i)
      const leftEdge = Math.max(...left.map((part) => part.x + part.width))
      const gap = right[0].x - leftEdge
      if (gap >= 40 && left.map((part) => part.text).join('').trim().length >= 10 &&
          right.map((part) => part.text).join('').trim().length >= 10) {
        gaps.push((leftEdge + right[0].x) / 2)
      }
    }
  }
  const split = gaps.length >= 3 ? median(gaps) : null
  const hasColumns = split !== null && gaps.filter((gap) => Math.abs(gap - split) <= 35).length >= 3

  function makeLine(parts, y) {
    let text = ''
    let right = null
    for (const part of parts) {
      const gap = right === null ? 0 : part.x - right
      const suffix = /(?:^|\s)(?:do|re|mi|fa|sol|la|si|[a-g])[#b]?(?:m|-)?$/iu.test(text) &&
        /^\s*\d/u.test(part.text) && gap <= Math.max(4, (part.height || 10) * 0.6)
      if (text && gap > 1.5 && !/\s$/u.test(text) && !/^\s/u.test(part.text) && !suffix) text += ' '
      text += suffix ? part.text.trimStart() : part.text
      right = Math.max(right ?? -Infinity, part.x + part.width)
    }
    return { text, y, fragments: parts }
  }

  return rows.flatMap((row) => {
    const left = row.fragments.filter((part) => part.x < split)
    const right = row.fragments.filter((part) => part.x >= split)
    if (hasColumns && left.length && right.length &&
        left.every((part) => part.x + part.width <= split)) {
      return [makeLine(left, row.y), makeLine(right, row.y)]
    }
    return [makeLine(row.fragments, row.y)]
  })
}

export function extractLines(items) {
  return extractPositionedLines(items).map((line) => line.text)
}

export function withoutPageMargins(layout, pageView) {
  const bottom = pageView[1]
  const height = pageView[3] - bottom
  return layout.filter((line) => {
    const text = line.text.trim()
    const atBottom = line.y <= bottom + height * 0.1
    const atTop = line.y >= bottom + height * 0.9
    return !(atBottom && /^\d+$/u.test(text)) &&
      !((atBottom || atTop) && /^(?:https?:\/\/)?www\.\S+$/iu.test(text))
  })
}

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}

function bounds(line) {
  return {
    left: Math.min(...line.fragments.map((fragment) => fragment.x)),
    right: Math.max(...line.fragments.map((fragment) => fragment.x + fragment.width)),
  }
}

export function orderPositionedLines(lines) {
  const unique = []
  for (const line of lines) {
    if (!line.fragments.length || !line.text.trim()) continue
    const box = bounds(line)
    if (unique.some((other) => other.text === line.text && Math.abs(other.y - line.y) < 1 &&
      Math.abs(other.left - box.left) < 1 && Math.abs(other.right - box.right) < 1)) continue
    unique.push({ ...line, ...box })
  }

  const gaps = []
  for (let i = 0; i < unique.length; i += 1) {
    for (let j = i + 1; j < unique.length; j += 1) {
      const a = unique[i]
      const b = unique[j]
      if (Math.abs(a.y - b.y) > 2 || a.text.trim().length < 10 || b.text.trim().length < 10) continue
      const [left, right] = a.left < b.left ? [a, b] : [b, a]
      if (right.left - left.right >= 40) gaps.push({ split: (left.right + right.left) / 2, y: (a.y + b.y) / 2 })
    }
  }
  const split = gaps.length >= 3 ? median(gaps.map((gap) => gap.split)) : null
  const matchingGaps = split === null ? [] : gaps.filter((gap) => Math.abs(gap.split - split) <= 35)
  const hasColumns = matchingGaps.length >= 3
  let ordered
  if (!hasColumns) {
    ordered = unique.sort((a, b) => b.y - a.y || a.left - b.left).map((line) => ({ ...line, column: 0 }))
  } else {
    const firstPairY = Math.max(...matchingGaps.map((gap) => gap.y))
    const prefix = unique.filter((line) => line.y > firstPairY + 2).sort((a, b) => b.y - a.y || a.left - b.left)
    const rest = unique.filter((line) => line.y <= firstPairY + 2)
    const spanning = rest.filter((line) => line.left < split && line.right > split).sort((a, b) => b.y - a.y)
    const columns = rest.filter((line) => !spanning.includes(line))
    ordered = prefix.map((line) => ({ ...line, column: -1 }))
    let upper = Infinity
    for (const separator of [...spanning, null]) {
      const lower = separator?.y ?? -Infinity
      const band = columns.filter((line) => line.y <= upper && line.y > lower)
      for (const side of [0, 1]) {
        ordered.push(...band.filter((line) => (line.left < split ? 0 : 1) === side)
          .sort((a, b) => b.y - a.y || a.left - b.left).map((line) => ({ ...line, column: side })))
      }
      if (separator) ordered.push({ ...separator, column: -1 })
      upper = lower
    }
  }

  const deltas = []
  for (let i = 1; i < ordered.length; i += 1) {
    const delta = ordered[i - 1].y - ordered[i].y
    if (ordered[i - 1].column === ordered[i].column && delta > 2) deltas.push(delta)
  }
  const spacing = deltas.length ? median(deltas) : 0
  return ordered.map((line, index) => {
    const previous = ordered[index - 1]
    return {
      ...line,
      breakBefore: Boolean(previous && spacing && previous.column === line.column && previous.y - line.y > spacing * 1.8),
    }
  })
}
