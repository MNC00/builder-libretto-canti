export function reviewNeedsRecovery(candidates, error) {
  return Boolean(error) || candidates.some((candidate) => candidate.status !== 'saved' && candidate.choice !== 'exclude')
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
