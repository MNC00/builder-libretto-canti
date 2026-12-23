import { useEffect, useMemo, useState } from 'react'
import { supabase } from './supabaseClient'
import { chooseUnresolvedDuplicates, findDuplicateMatches, formatDuplicateScores, hasChords, hasDuplicate } from './duplicates'
import { formatReplacementConflict, getReplacementConflicts, reviewNeedsRecovery, toggleExclusion, updateReviewedSong } from './pdfReviewState'
import SongFields, { editorContentError } from './SongFields'
import { fetchAllPages } from './catalog'
import SongComparison from './SongComparison'

const button = 'rounded border border-slate-400 px-3 py-2 text-sm disabled:opacity-50'

function hasSongText(song) {
  return song.contenuto.some((section) =>
    section.righe.some((line) => line.some((part) => part.tipo === 'testo' && part.valore.trim())),
  )
}

async function getArchive() {
  return fetchAllPages((from, to) => supabase.from('canti_solo_testo')
    .select('id,titolo,contenuto,canti_con_accordi(contenuto)', { count: 'exact' }).order('titolo').order('id').range(from, to))
}

export default function PdfReview({ songs, onSaved, onBusyChange, onReviewIncomplete }) {
  const [candidates, setCandidates] = useState(() => songs.map((item) => ({ song: item, requestId: crypto.randomUUID(), choice: '', status: 'pending', error: '' })))
  const [archive, setArchive] = useState([])
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [expanded, setExpanded] = useState(() => new Set())
  const [comparing, setComparing] = useState(() => new Set())
  const [progress, setProgress] = useState(null)
  const songKey = JSON.stringify(candidates.map(({ song }) => ({ titolo: song.titolo, contenuto: song.contenuto })))
  const duplicates = useMemo(() => findDuplicateMatches(JSON.parse(songKey), archive), [songKey, archive])
  const unresolved = candidates.filter((candidate, index) => candidate.status !== 'saved' && !candidate.choice && hasDuplicate(duplicates[index])).length
  const duplicateCount = duplicates.filter(hasDuplicate).length
  const savedCount = candidates.filter((candidate) => candidate.status === 'saved').length
  const excludedCount = candidates.filter((candidate) => candidate.choice === 'exclude' && candidate.status !== 'saved').length
  const failedCount = candidates.filter((candidate) => candidate.status === 'error').length
  const incomplete = reviewNeedsRecovery(candidates, error)
  const missingTextCount = candidates.filter((candidate) => candidate.status !== 'saved' && candidate.choice !== 'exclude' && !hasSongText(candidate.song)).length
  const conflicts = getReplacementConflicts(candidates, archive)
  const conflictIndices = new Set(conflicts.flatMap((conflict) => conflict.indices))
  const matches = candidates.map((candidate, index) => ({ candidate, index })).filter(({ candidate, index }) => {
    if (!candidate.song.titolo.toLocaleLowerCase('it-IT').includes(search.trim().toLocaleLowerCase('it-IT'))) return false
    if (filter === 'duplicates') return hasDuplicate(duplicates[index])
    if (filter === 'unresolved') return candidate.status !== 'saved' && !candidate.choice && hasDuplicate(duplicates[index])
    if (filter === 'conflicts') return conflictIndices.has(index)
    if (filter === 'excluded') return candidate.status !== 'saved' && candidate.choice === 'exclude'
    if (filter === 'errors') return candidate.status === 'error' || (candidate.status !== 'saved' && candidate.choice !== 'exclude' && !hasSongText(candidate.song))
    return true
  })

  useEffect(() => {
    onReviewIncomplete(incomplete)
  }, [incomplete, onReviewIncomplete])

  useEffect(() => {
    let active = true
    getArchive().then((items) => {
      if (active) { setArchive(items); setReady(true) }
    }).catch((failure) => {
      if (active) setError(`Impossibile controllare i duplicati: ${failure.message}`)
    })
    return () => { active = false }
  }, [])

  useEffect(() => {
    setCandidates((previous) => {
      let changed = false
      const next = previous.map((candidate, index) => {
        const eligible = duplicates[index].archive.filter(({ song }) => !song.canti_con_accordi)
        if (candidate.status !== 'saved' && !candidate.choice && hasChords(candidate.song.contenuto) && eligible.length === 1 && duplicates[index].archive.length === 1) {
          changed = true
          return { ...candidate, choice: 'replace', targetId: eligible[0].song.id }
        }
        return candidate
      })
      return changed ? next : previous
    })
  }, [duplicates, candidates])

  function update(index, change) {
    setCandidates((previous) => previous.map((item, position) => {
      if (position !== index) return item
      const next = change(item)
      const changedRequest = next.song !== item.song || next.choice !== item.choice || next.targetId !== item.targetId
      return item.status === 'error' && changedRequest ? { ...next, requestId: crypto.randomUUID() } : next
    }))
  }

  function toggleExpanded(index) {
    setExpanded((previous) => {
      const next = new Set(previous)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }

  async function importAll() {
    setBusy(true)
    onBusyChange(true)
    setError('')
    let saved = false
    let failed = false
    let completed = false
    try {
      const latestArchive = await getArchive()
      setArchive(latestArchive)
      const latestDuplicates = findDuplicateMatches(candidates.map((candidate) => candidate.song), latestArchive)
      if (getReplacementConflicts(candidates, latestArchive).length > 0) {
        setFilter('conflicts')
        setSearch('')
        return
      }
      const incomplete = candidates.some((candidate, index) =>
        candidate.status !== 'saved' && hasDuplicate(latestDuplicates[index]) && !candidate.choice,
      )
      if (incomplete) {
        setFilter('unresolved')
        setSearch('')
        setError('Scegli cosa fare per ogni possibile duplicato prima di importare.')
        return
      }
      for (let index = 0; index < candidates.length; index += 1) {
        setProgress({ current: index + 1, total: candidates.length })
        const candidate = candidates[index]
        if (candidate.status === 'saved') continue
        if (candidate.choice === 'exclude') {
          update(index, (item) => ({ ...item, status: 'excluded', error: '' }))
          continue
        }
        if (candidate.choice === 'replace' && !latestDuplicates[index].archive.some(({ song }) => song.id === candidate.targetId)) {
          failed = true
          update(index, (item) => ({ ...item, choice: '', targetId: '', status: 'error', error: 'Il canto selezionato non è più disponibile. Scegli nuovamente.' }))
          continue
        }
        const contentError = editorContentError(candidate.song.contenuto, candidate.song.rawError)
        if (contentError || !candidate.song.titolo.trim() || !hasSongText(candidate.song)) {
          failed = true
          update(index, (item) => ({ ...item, status: 'error', error: contentError || 'Inserisci titolo e testo.' }))
          continue
        }
        const args = {
          p_richiesta_id: candidate.requestId,
          p_titolo: candidate.song.titolo,
          p_contenuto: candidate.song.contenuto,
        }
        if (candidate.choice === 'replace') args.p_id = candidate.targetId
        const { data: savedId, error: saveError } = await supabase.rpc(candidate.choice === 'replace' ? 'sostituisci_canto_importato' : 'importa_canto', args)
        if (saveError || !savedId || (candidate.choice === 'replace' && savedId !== candidate.targetId)) {
          failed = true
          update(index, (item) => ({ ...item, status: 'error', error: saveError?.message || 'Salvataggio non confermato.' }))
        } else {
          update(index, (item) => ({ ...item, status: 'saved', error: '' }))
          saved = true
        }
      }
      completed = true
    } catch (failure) {
      setError(`Importazione non riuscita: ${failure.message}`)
    } finally {
      if (saved) onSaved()
      if (failed) {
        setFilter('errors')
        setSearch('')
      } else if (completed) {
        setFilter((previous) => previous === 'errors' || previous === 'unresolved' || previous === 'conflicts' ? 'all' : previous)
      }
      setProgress(null)
      setBusy(false)
      onBusyChange(false)
    }
  }

  return (
    <section className="mt-6 grid gap-4" aria-labelledby="review-title">
      <div>
        <h4 id="review-title" className="text-lg font-semibold">Revisione dei canti estratti</h4>
        <p className="mt-1 text-sm text-slate-600">Apri un canto per correggerlo. Nulla viene salvato prima di «Importa Tutto».</p>
        <p className="mt-2 text-sm" role="status">
          {candidates.length} proposti · {ready ? `${duplicateCount} possibili duplicati · ${unresolved} da decidere` : 'Controllo duplicati in corso...'} · {savedCount} importati · {excludedCount} esclusi{missingTextCount > 0 && ` · ${missingTextCount} senza testo`}{failedCount > 0 && ` · ${failedCount} con errori`}
        </p>
      </div>
      {conflicts.length > 0 && (
        <div role="alert" className="text-red-700">
          {conflicts.map((conflict) => <p key={conflict.targetId}>{formatReplacementConflict(conflict, candidates)}</p>)}
          <p>Scegli una sola sostituzione per ciascun canto in archivio.</p>
        </div>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm">Cerca per titolo
          <input className="rounded border border-slate-400 px-3 py-2" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <label className="grid gap-1 text-sm">Mostra
          <select className="rounded border border-slate-400 px-3 py-2" value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="all">Tutti i canti</option>
            <option value="duplicates">Possibili duplicati</option>
            <option value="unresolved">Duplicati senza scelta</option>
            <option value="conflicts">Conflitti ({conflictIndices.size})</option>
            <option value="excluded">Canti esclusi</option>
            <option value="errors">Da correggere / errori</option>
          </select>
        </label>
        <span className="text-sm text-slate-600">{matches.length} visibili</span>
      </div>
      <div className="rounded border border-amber-300 bg-amber-50 p-3">
        <p className="font-semibold">Azioni sui duplicati senza scelta ({unresolved})</p>
        <p className="mt-1 text-sm">Si applicano a tutti i canti proposti, anche se nascosti dai filtri. Le scelte già fatte non cambiano.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className={button} disabled={!ready || busy} onClick={() => setCandidates((previous) => previous.map((item, index) => {
            const eligible = duplicates[index].archive.filter(({ song }) => !song.canti_con_accordi)
            return item.status !== 'saved' && hasChords(item.song.contenuto) && eligible.length === 1 && duplicates[index].archive.length === 1
              ? { ...item, requestId: item.status === 'error' && (item.choice !== 'replace' || item.targetId !== eligible[0].song.id) ? crypto.randomUUID() : item.requestId, choice: 'replace', targetId: eligible[0].song.id, status: 'pending', error: '' } : item
          }))}>Sostituisci tutti con versione accordi</button>
          <button type="button" className={button} disabled={!ready || busy || !unresolved} onClick={() => setCandidates((previous) => chooseUnresolvedDuplicates(previous, duplicates, 'exclude'))}>Escludi duplicati senza scelta</button>
          <button type="button" className={button} disabled={!ready || busy || !unresolved} onClick={() => setCandidates((previous) => chooseUnresolvedDuplicates(previous, duplicates, 'include'))}>Importa duplicati senza scelta</button>
        </div>
      </div>
      {matches.length === 0 && <p>Nessun canto corrisponde ai filtri.</p>}
      <div className="pdf-review-list grid gap-3" tabIndex={0} role="region" aria-label="Canti da revisionare">
        {matches.map(({ candidate, index }) => {
          const duplicate = duplicates[index]
          const isOpen = expanded.has(index)
          const setSong = (change) => update(index, (item) => updateReviewedSong(item, change))
          return (
            <article className={`rounded border p-3 ${conflictIndices.has(index) ? 'border-red-600 bg-red-50' : hasDuplicate(duplicate) ? 'border-amber-400 bg-amber-50' : 'border-slate-300'}`} key={candidate.requestId}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h5 className="font-semibold">{index + 1}. {candidate.song.titolo || 'Senza titolo'}</h5>
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  {duplicate.archive.map((match) => <span key={match.song.id} className="rounded bg-amber-200 px-2 py-1 font-semibold">Possibile duplicato: {match.song.titolo} — {formatDuplicateScores(match)}</span>)}
                  {duplicate.batch.map((match) => <span key={`batch-${match.index}`} className="rounded bg-amber-200 px-2 py-1 font-semibold">Possibile duplicato: {match.index + 1}. {candidates[match.index].song.titolo} — {formatDuplicateScores(match)}</span>)}
                  {candidate.status === 'saved' && <span className="rounded bg-green-100 px-2 py-1">Importato</span>}
                  {candidate.choice === 'exclude' && candidate.status !== 'saved' && <span className="rounded bg-slate-200 px-2 py-1">Escluso</span>}
                  {candidate.status === 'error' && <span className="rounded bg-red-100 px-2 py-1">Da correggere</span>}
                  {candidate.status !== 'saved' && candidate.choice !== 'exclude' && !hasSongText(candidate.song) && <span className="rounded bg-red-100 px-2 py-1">Testo mancante</span>}
                  {candidate.status !== 'saved' && (
                    <button type="button" className={button} disabled={busy}
                      aria-label={`${candidate.choice === 'exclude' ? 'Reincludi' : 'Escludi'} canto ${index + 1}: ${candidate.song.titolo || 'Senza titolo'}`}
                      onClick={() => update(index, toggleExclusion)}>
                      {candidate.choice === 'exclude' ? 'Reincludi canto' : 'Escludi canto'}
                    </button>
                  )}
                  <button type="button" className={button} aria-expanded={isOpen} onClick={() => toggleExpanded(index)}>{isOpen ? 'Chiudi' : 'Rivedi'}<span className="sr-only"> {candidate.song.titolo}</span></button>
                </div>
              </div>
              {(hasDuplicate(duplicate) || candidate.choice === 'include') && (
                <div className="mt-3 text-sm">
                  {duplicate.archive.length > 0 && <p>Simile nell'archivio: {duplicate.archive.map(({ song }) => song.titolo).join(', ')}</p>}
                  {duplicate.batch.length > 0 && <p>Simile tra i canti proposti: {duplicate.batch.map(({ index: other }) => `${other + 1}. ${candidates[other].song.titolo}`).join(', ')}</p>}
                  {!hasDuplicate(duplicate) && <p>Questo canto non risulta più simile a un altro. Puoi cambiare la scelta precedente.</p>}
                  {candidate.status !== 'saved' && (
                    <label className="mt-2 grid max-w-sm gap-1 font-medium">Scelta per {candidate.song.titolo}
                      <select className="rounded border border-slate-400 bg-white px-3 py-2 font-normal" disabled={busy} value={candidate.choice} onChange={(event) => update(index, (item) => ({ ...item, choice: event.target.value, targetId: item.targetId || (duplicate.archive.length === 1 ? duplicate.archive[0].song.id : ''), status: 'pending', error: '' }))}>
                        <option value="">Scegli un'azione</option>
                        {duplicate.archive.length > 0 && <option value="replace">Sostituisci esistente</option>}
                        <option value="include">Importa come nuovo canto</option>
                        <option value="exclude">Mantieni esistente</option>
                      </select>
                    </label>
                  )}
                  {duplicate.archive.length > 0 && <>
                    <label className="mt-2 grid max-w-sm gap-1 font-medium">Canto in archivio da confrontare o sostituire
                      <select className="rounded border border-slate-400 bg-white px-3 py-2 font-normal" disabled={busy || candidate.status === 'saved'} value={candidate.targetId || ''} onChange={(event) => update(index, (item) => ({ ...item, targetId: event.target.value, status: 'pending', error: '' }))}>
                        <option value="">Seleziona un canto</option>
                        {duplicate.archive.map(({ song }) => <option key={song.id} value={song.id}>{song.titolo} — {song.canti_con_accordi ? 'Con accordi' : 'Solo testo'} ({song.id.slice(0, 8)})</option>)}
                      </select>
                    </label>
                    <button type="button" className={`${button} mt-2`} onClick={() => {
                      if (!candidate.targetId && duplicate.archive.length === 1) update(index, (item) => ({ ...item, targetId: duplicate.archive[0].song.id }))
                      setComparing((previous) => {
                        const next = new Set(previous)
                        if (next.has(index)) next.delete(index); else next.add(index)
                        return next
                      })
                    }}>Confronta</button>
                    {comparing.has(index) && (() => {
                      const match = duplicate.archive.find(({ song }) => song.id === candidate.targetId)
                      const existing = match?.song
                      return existing ? <><p className="mt-2 font-semibold">Somiglianza: {formatDuplicateScores(match)}</p><SongComparison
                        left={{ label: 'In archivio', titolo: existing.titolo, contenuto: existing.canti_con_accordi?.contenuto ?? existing.contenuto, chords: Boolean(existing.canti_con_accordi) }}
                        right={{ label: 'Nuovo importato', titolo: candidate.song.titolo, contenuto: candidate.song.contenuto, chords: hasChords(candidate.song.contenuto) }} /></>
                        : <p className="mt-2">Seleziona il canto da confrontare.</p>
                    })()}
                  </>}
                </div>
              )}
              {candidate.song.warnings?.length > 0 && (
                <div className="mt-3 rounded border border-amber-300 bg-amber-50 p-3 text-sm">
                  <p className="font-semibold">Da controllare nell'estrazione</p>
                  <ul className="mt-1 list-disc pl-5">
                    {candidate.song.warnings.map((warning) => <li key={warning}>{warning}</li>)}
                  </ul>
                </div>
              )}
              {candidate.error && <p className="mt-2 text-red-700" role="alert">Non importato: {candidate.error}</p>}
              {isOpen && (
                <fieldset className="mt-4 grid gap-3" disabled={busy || candidate.status === 'saved'}>
                  <legend className="sr-only">Modifica {candidate.song.titolo}</legend>
                  <SongFields song={candidate.song} setSong={setSong} />
                </fieldset>
              )}
            </article>
          )
        })}
      </div>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {!ready && error && (
        <button type="button" className={`${button} justify-self-start`} onClick={async () => {
          setError('')
          try { setArchive(await getArchive()); setReady(true) }
          catch (failure) { setError(`Impossibile controllare i duplicati: ${failure.message}`) }
        }}>Riprova il controllo dei duplicati</button>
      )}
      {progress && <p role="status">Importazione: {progress.current} di {progress.total}</p>}
      <button type="button" className="justify-self-start rounded bg-slate-800 px-4 py-2 text-white disabled:opacity-50" onClick={importAll} disabled={!ready || busy}>
        {busy ? 'Importazione in corso...' : 'Importa Tutto'}
      </button>
    </section>
  )
}
