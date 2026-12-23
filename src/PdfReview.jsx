import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import { similarTitles } from './duplicates'
import SongFields from './SongFields'

async function getTitles() {
  const { data, error } = await supabase.from('canti_solo_testo').select('titolo')
  if (error) throw error
  return data.map((item) => item.titolo)
}

function findDuplicates(candidates, index, titles) {
  const title = candidates[index].song.titolo
  return [...titles, ...candidates.filter((_, position) => position !== index).map((item) => item.song.titolo)]
    .filter((other) => similarTitles(title, other))
}

export default function PdfReview({ songs, onSaved, onBusyChange }) {
  const [candidates, setCandidates] = useState(() => songs.map((item) => ({ song: item, requestId: crypto.randomUUID(), choice: '', status: 'pending', error: '' })))
  const [titles, setTitles] = useState([])
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getTitles().then((items) => {
      if (active) { setTitles(items); setReady(true) }
    }).catch((failure) => {
      if (active) setError(`Impossibile controllare i duplicati: ${failure.message}`)
    })
    return () => { active = false }
  }, [])

  function update(index, change) {
    setCandidates((previous) => previous.map((item, position) => position === index ? change(item) : item))
  }

  async function importAll() {
    setBusy(true)
    onBusyChange(true)
    setError('')
    try {
      const latestTitles = await getTitles()
      setTitles(latestTitles)
      const incomplete = candidates.some((candidate, index) =>
        candidate.status !== 'saved' && findDuplicates(candidates, index, latestTitles).length > 0 && !candidate.choice,
      )
      if (incomplete) {
        setError('Scegli cosa fare per ogni possibile duplicato prima di importare.')
        return
      }
      for (let index = 0; index < candidates.length; index += 1) {
        const candidate = candidates[index]
        if (candidate.status === 'saved') continue
        if (candidate.choice === 'exclude') {
          update(index, (item) => ({ ...item, status: 'excluded', error: '' }))
          continue
        }
        const hasText = candidate.song.contenuto.some((section) =>
          section.righe.some((line) => line.some((part) => part.tipo === 'testo' && part.valore.trim())),
        )
        if (!candidate.song.titolo.trim() || !hasText) {
          update(index, (item) => ({ ...item, status: 'error', error: 'Inserisci titolo e testo.' }))
          continue
        }
        const { error: saveError } = await supabase.rpc('importa_canto', {
          p_richiesta_id: candidate.requestId,
          p_titolo: candidate.song.titolo,
          p_contenuto: candidate.song.contenuto,
        })
        if (saveError) {
          update(index, (item) => ({ ...item, status: 'error', error: saveError.message }))
        } else {
          update(index, (item) => ({ ...item, status: 'saved', error: '' }))
          onSaved()
        }
      }
    } catch (failure) {
      setError(`Importazione non riuscita: ${failure.message}`)
    } finally {
      setBusy(false)
      onBusyChange(false)
    }
  }

  return (
    <section className="mt-4 grid gap-4" aria-labelledby="review-title">
      <h4 id="review-title" className="text-lg font-semibold">Revisione dei canti estratti</h4>
      {candidates.map((candidate, index) => {
        const duplicates = findDuplicates(candidates, index, titles)
        const setSong = (change) => update(index, (item) => {
          const next = typeof change === 'function' ? change(item.song) : change
          return { ...item, song: next, choice: next.titolo !== item.song.titolo ? '' : item.choice, status: 'pending', error: '' }
        })
        return (
          <article className="grid gap-3 rounded border border-slate-300 p-4" key={index}>
            <h5 className="font-semibold">Canto {index + 1}: {candidate.song.titolo}</h5>
            <fieldset className="grid gap-3" disabled={busy || candidate.status === 'saved'}>
              <SongFields song={candidate.song} setSong={setSong} />
              {(duplicates.length > 0 || candidate.choice) && (
                <label className="grid gap-1">
                  Possibile duplicato: {duplicates.join(', ')}
                  <select value={candidate.choice} onChange={(event) => update(index, (item) => ({ ...item, choice: event.target.value, status: 'pending' }))}>
                    <option value="">Scegli un'azione</option>
                    <option value="include">Importa come nuovo canto</option>
                    <option value="exclude">Escludi</option>
                  </select>
                </label>
              )}
            </fieldset>
            {candidate.status === 'saved' && <p role="status">Importato.</p>}
            {candidate.status === 'excluded' && <p role="status">Escluso.</p>}
            {candidate.error && <p role="alert">Non importato: {candidate.error}</p>}
          </article>
        )
      })}
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {!ready && error && (
        <button type="button" onClick={async () => {
          setError('')
          try { setTitles(await getTitles()); setReady(true) }
          catch (failure) { setError(`Impossibile controllare i duplicati: ${failure.message}`) }
        }}>Riprova il controllo dei duplicati</button>
      )}
      <button type="button" className="justify-self-start rounded bg-slate-800 px-4 py-2 text-white disabled:opacity-50" onClick={importAll} disabled={!ready || busy}>
        {busy ? 'Importazione in corso...' : 'Importa Tutto'}
      </button>
    </section>
  )
}
