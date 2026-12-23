export function reviewNeedsRecovery(candidates, error) {
  return Boolean(error) || candidates.some((candidate) => candidate.status !== 'saved' && candidate.choice !== 'exclude')
}

export function getReplacementConflicts(candidates, archive) {
  const groups = new Map()
  candidates.forEach((candidate, index) => {
    if (candidate.status === 'saved' || candidate.choice !== 'replace' || !candidate.targetId) return
    const indices = groups.get(candidate.targetId) ?? []
    indices.push(index)
    groups.set(candidate.targetId, indices)
  })
  return [...groups]
    .filter(([, indices]) => indices.length > 1)
    .map(([targetId, indices]) => ({
      targetId,
      targetTitle: archive.find((song) => song.id === targetId)?.titolo ?? `Canto non più disponibile (${targetId})`,
      indices,
    }))
}

export function formatReplacementConflict(conflict, candidates) {
  const titles = conflict.indices.map((index) => `"${index + 1}. ${candidates[index].song.titolo || 'Senza titolo'}"`)
  return `Conflitto su "${conflict.targetTitle}": selezionato da ${titles.slice(0, -1).join(', ')} e ${titles.at(-1)}`
}

export function toggleExclusion(candidate) {
  if (candidate.status === 'saved') return candidate
  return { ...candidate, choice: candidate.choice === 'exclude' ? '' : 'exclude', status: 'pending', error: '' }
}

export function updateReviewedSong(candidate, change) {
  const song = typeof change === 'function' ? change(candidate.song) : change
  const changed = song.titolo !== candidate.song.titolo || song.contenuto !== candidate.song.contenuto
  return {
    ...candidate,
    song,
    choice: changed && candidate.choice !== 'exclude' ? '' : candidate.choice,
    targetId: changed ? '' : candidate.targetId,
    status: 'pending',
    error: '',
  }
}
