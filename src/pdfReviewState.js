export function toggleExclusion(candidate) {
  if (candidate.status === 'saved') return candidate
  return { ...candidate, choice: candidate.choice === 'exclude' ? '' : 'exclude', status: 'pending', error: '' }
}

export function updateReviewedSong(candidate, change) {
  const song = typeof change === 'function' ? change(candidate.song) : change
  return {
    ...candidate,
    song,
    choice: song.titolo !== candidate.song.titolo && candidate.choice !== 'exclude' ? '' : candidate.choice,
    status: 'pending',
    error: '',
  }
}
