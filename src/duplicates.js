import { parseChordLine } from './chordLine.js'

function normalize(title) {
  return title.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('it-IT').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
}

function normalizeForDuplicates(value) {
  return value
    .replace(/\(?\bpag(?:ina)?\.?[^\S\r\n]*\d+[^\S\r\n]*\)?/giu, ' ')
    .replace(/^[^\S\r\n]*\d+[^\S\r\n]*[.):-]?[^\S\r\n]*/gmu, '')
    .replace(/[^\S\r\n(.-]*[.(\-]?\d+[^\S\r\n]*[).]?[^\S\r\n]*$/gmu, '')
    .normalize('NFD').replace(/\p{M}/gu, '')
    .toLocaleLowerCase('it-IT')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/gu, ' ')
}

function bigrams(value) {
  const counts = new Map()
  for (let index = 0; index < value.length - 1; index += 1) {
    const pair = value.slice(index, index + 2)
    counts.set(pair, (counts.get(pair) ?? 0) + 1)
  }
  return counts
}

function prepareSong(song) {
  const title = typeof song === 'string' ? song : song.titolo
  const content = typeof song === 'string' ? [] : song.contenuto ?? []
  const text = content.flatMap((section) => section.righe.map((line) => parseChordLine(line).characters.join(''))).join('\n')
  const cleanTitle = normalizeForDuplicates(parseChordLine(title).characters.join(''))
  const cleanText = normalizeForDuplicates(text)
  return { title: cleanTitle, text: cleanText, titleBigrams: bigrams(cleanTitle), textBigrams: bigrams(cleanText) }
}

function dice(first, second, firstPairs, secondPairs) {
  if (!first || !second) return 0
  if (first === second) return 1
  const total = first.length + second.length - 2
  if (total <= 0) return 0
  let common = 0
  for (const [pair, count] of firstPairs) common += Math.min(count, secondPairs.get(pair) ?? 0)
  return 2 * common / total
}

function compare(first, second) {
  return {
    titleScore: dice(first.title, second.title, first.titleBigrams, second.titleBigrams),
    textScore: dice(first.text, second.text, first.textBigrams, second.textBigrams),
  }
}

export function formatDuplicateScores({ titleScore, textScore }) {
  return `${Math.floor(titleScore * 100)}% titolo / ${Math.floor(textScore * 100)}% testo`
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

export function findDuplicateMatches(candidates, archive) {
  const matches = candidates.map(() => ({ archive: [], batch: [] }))
  const preparedCandidates = candidates.map(prepareSong)
  const preparedArchive = [...new Set(archive)].map((song) => ({ song, prepared: prepareSong(song) }))
  candidates.forEach((_, index) => {
    for (const { song, prepared } of preparedArchive) {
      const scores = compare(preparedCandidates[index], prepared)
      if (scores.titleScore >= 0.7 || scores.textScore >= 0.9) matches[index].archive.push({ song, ...scores })
    }
    for (let other = 0; other < index; other += 1) {
      const scores = compare(preparedCandidates[index], preparedCandidates[other])
      if (scores.titleScore >= 0.7 || scores.textScore >= 0.9) {
        matches[index].batch.push({ index: other, ...scores })
        matches[other].batch.push({ index, ...scores })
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
