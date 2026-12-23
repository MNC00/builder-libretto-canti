function normalize(title) {
  return title.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('it-IT').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
}

export function similarTitles(first, second) {
  const a = normalize(first)
  const b = normalize(second)
  if (!a || !b) return false
  if (a === b) return true
  if (Math.min(a.length, b.length) < 5) return false
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index)
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i]
    for (let j = 1; j <= b.length; j += 1) {
      row[j] = Math.min(row[j - 1] + 1, previous[j] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    previous = row
  }
  return previous[b.length] / Math.max(a.length, b.length) <= 0.15
}
