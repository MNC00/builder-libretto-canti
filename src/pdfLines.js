export function extractLines(items) {
  const lines = []
  let text = ''
  let y = null
  let right = null

  function flush() {
    if (text) lines.push(text)
    text = ''
    y = null
    right = null
  }

  for (const item of items) {
    if (typeof item.str !== 'string') continue
    const x = item.transform[4]
    const itemY = item.transform[5]
    if (y !== null && Math.abs(y - itemY) > 2) flush()
    if (text && right !== null && x - right > 1.5 && !/\s$/.test(text) && !/^\s/.test(item.str)) text += ' '
    text += item.str
    y = itemY
    right = x + item.width
    if (item.hasEOL) flush()
  }
  flush()
  return lines
}
