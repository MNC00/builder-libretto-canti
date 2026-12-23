function normalize(title) {
  return title.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('it-IT').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
}

export function similarTitles(first, second) {
  const a = normalize(first)
  const b = normalize(second)
  if (!a || !b) return false
  if (a === b) return true
  if (Math.min(a.length, b.length) < 5) return false
  if (Math.abs(a.length - b.length) / Math.max(a.length, b.length) > 0.15) return false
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

export function titleSimilarity(first, second) {
  const a = normalize(first)
  const b = normalize(second)
  if (!a || !b) return 0
  const wordsA = new Set(a.split(' '))
  const wordsB = new Set(b.split(' '))
  const common = [...wordsA].filter((word) => wordsB.has(word)).length
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index)
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i]
    for (let j = 1; j <= b.length; j += 1) {
      row[j] = Math.min(row[j - 1] + 1, previous[j] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    previous = row
  }
  return Math.max(common / Math.max(wordsA.size, wordsB.size), 1 - previous[b.length] / Math.max(a.length, b.length))
}

export function hasChords(content) {
  return content.some((section) => section.righe.some((line) => line.some((part) => part.tipo === 'accordo')))
}

export function findDuplicateMatches(candidateTitles, archiveTitles) {
  const matches = candidateTitles.map(() => ({ archive: [], batch: [] }))
  candidateTitles.forEach((title, index) => {
    matches[index].archive = [...new Set(archiveTitles.filter((other) => similarTitles(title, typeof other === 'string' ? other : other.titolo)))]
    for (let other = 0; other < index; other += 1) {
      if (similarTitles(title, candidateTitles[other])) {
        matches[index].batch.push(other)
        matches[other].batch.push(index)
      }
    }
  })
  return matches
}

export function hasDuplicate(matches) {
  return matches.archive.length > 0 || matches.batch.length > 0
}

export function chooseUnresolvedDuplicates(candidates, matches, choice) {
  return candidates.map((candidate, index) => (
    candidate.status !== 'saved' && !candidate.choice && hasDuplicate(matches[index])
      ? { ...candidate, choice, status: 'pending', error: '' }
      : candidate
  ))
}
