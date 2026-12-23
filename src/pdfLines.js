export function extractPositionedLines(items) {
  const lines = []
  let text = ''
  let y = null
  let right = null
  let fragments = []

  function flush() {
    if (text) lines.push({ text, y, fragments })
    text = ''
    y = null
    right = null
    fragments = []
  }

  for (const item of items) {
    if (typeof item.str !== 'string') continue
    const x = item.transform[4]
    const itemY = item.transform[5]
    if (y !== null && Math.abs(y - itemY) > 2) flush()
    if (text && right !== null && x - right > 1.5 && !/\s$/.test(text) && !/^\s/.test(item.str)) text += ' '
    text += item.str
    if (item.str) fragments.push({ text: item.str, x, y: itemY, width: item.width, height: item.height })
    y = itemY
    right = x + item.width
    if (item.hasEOL) flush()
  }
  flush()
  return lines
}

export function extractLines(items) {
  return extractPositionedLines(items).map((line) => line.text)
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
