import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from './supabaseClient'
import SongFields, { section, editorContentError } from './SongFields'
import { useWorkStatus } from './WorkGuard'
import { catalogResults, fetchAllPages, fetchCatalog, matchesTitle } from './catalog'
import { deleteSongRecord, mergeSongRecords } from './songApi'
import { titleSimilarity } from './duplicates'
import SongComparison from './SongComparison'
import CatalogControls from './CatalogControls'
import SongPreview from './SongPreview'

const emptySong = () => ({ id: null, titolo: '', contenuto: [section()] })
const buttonStyle = 'rounded border border-slate-400 px-3 py-1 disabled:opacity-50'

async function fetchSongs() {
  return fetchCatalog(supabase)
}

export default function SongManager({ catalogVersion }) {
  const [songs, setSongs] = useState([])
  const [song, setSong] = useState(emptySong)
  const [savedSong, setSavedSong] = useState(emptySong)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')
  const [type, setType] = useState('all')
  const [letter, setLetter] = useState('')
  const [sort, setSort] = useState('title')
  const [preview, setPreview] = useState(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const [focusEditor, setFocusEditor] = useState(0)
  const [comparison, setComparison] = useState(null)
  const [comparisonSearch, setComparisonSearch] = useState('')
  const [usage, setUsage] = useState(null)
  const [usageError, setUsageError] = useState('')
  const editorRef = useRef(null)
  useWorkStatus('song', JSON.stringify(song) !== JSON.stringify(savedSong), saving)

  useEffect(() => {
    if (!focusEditor || !editorRef.current) return
    editorRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
    editorRef.current.focus({ preventScroll: true })
  }, [focusEditor])

  const loadSongs = useCallback(async () => {
    setSongs(await fetchSongs())
  }, [])

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const data = await fetchSongs()
        if (active) setSongs(data)
      } catch (loadError) {
        if (active) setError(`Impossibile caricare i canti: ${loadError.message}`)
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [catalogVersion])

  useEffect(() => {
    if (!comparison?.otherId) return undefined
    let active = true
    setUsage(null)
    setUsageError('')
    Promise.all([comparison.id, comparison.otherId].map(async (id) => {
      const rows = await fetchAllPages((from, to) => supabase.from('libretto_canti')
        .select('id,libretto_id', { count: 'exact' }).eq('canto_id', id).order('id').range(from, to))
      return new Set(rows.map((row) => row.libretto_id)).size
    })).then((counts) => { if (active) setUsage(counts) })
      .catch((failure) => { if (active) setUsageError(`Impossibile contare i libretti: ${failure.message}`) })
    return () => { active = false }
  }, [comparison?.id, comparison?.otherId])

  async function mergeSongs(keep, discard) {
    const dirty = [keep.id, discard.id].includes(song.id) && JSON.stringify(song) !== JSON.stringify(savedSong)
    if (!window.confirm(`Mantenere «${keep.titolo}» ed eliminare «${discard.titolo}»? I libretti saranno aggiornati.${dirty ? ' Le modifiche non salvate andranno perse.' : ''}`)) return
    setSaving(true)
    setError('')
    setMessage('')
    try {
      await mergeSongRecords(supabase, keep.id, discard.id)
      setComparison(null)
      if ([keep.id, discard.id].includes(song.id)) {
        const empty = emptySong()
        setSong(empty)
        setSavedSong(empty)
        setEditorOpen(false)
      }
      setMessage('Canti uniti e libretti aggiornati.')
      try { await loadSongs() }
      catch (failure) { setError(`Unione completata, ma impossibile aggiornare l'elenco: ${failure.message}`) }
    } catch (failure) {
      setError(`Impossibile unire i canti: ${failure.message}`)
    } finally {
      setSaving(false)
    }
  }

  function editSong(item) {
    if (JSON.stringify(song) !== JSON.stringify(savedSong) && !window.confirm('Abbandonare le modifiche non salvate?')) return
    const original = item.canti_con_accordi?.contenuto ?? item.contenuto
    if (!Array.isArray(original)) {
      setError('Il contenuto del canto non è valido.')
      return
    }
    const selected = { id: item.id, titolo: item.titolo, contenuto: structuredClone(original) }
    setSong(selected)
    setSavedSong(selected)
    setEditorOpen(true)
    setFocusEditor((value) => value + 1)
    setError('')
    setMessage('')
  }

  function newSong() {
    if (JSON.stringify(song) !== JSON.stringify(savedSong) && !window.confirm('Abbandonare le modifiche non salvate?')) return
    const empty = emptySong()
    setSong(empty)
    setSavedSong(empty)
    setEditorOpen(true)
    setFocusEditor((value) => value + 1)
    setError('')
    setMessage('')
  }

  async function deleteSong(item) {
    const draft = song.id === item.id && JSON.stringify(song) !== JSON.stringify(savedSong)
      ? ' Le modifiche non salvate andranno perse.' : ''
    if (!window.confirm(`Eliminare definitivamente «${item.titolo}»? Sarà rimosso da tutti i libretti, anche quelli pubblicati.${draft}`)) return
    setSaving(true)
    setError('')
    setMessage('')
    try {
      await deleteSongRecord(supabase, item.id)
      setSongs((previous) => previous.filter((entry) => entry.id !== item.id))
      if (song.id === item.id) {
        const empty = emptySong()
        setSong(empty)
        setSavedSong(empty)
        setEditorOpen(false)
      }
      setMessage('Canto eliminato dall’archivio e dai libretti.')
    } catch (failure) {
      setError(`Impossibile confermare l'eliminazione: ${failure.message}`)
    } finally {
      setSaving(false)
    }
  }

  async function save(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    const contentError = editorContentError(song.contenuto, song.rawError)
    if (contentError) {
      setError(contentError)
      return
    }
    const hasText = song.contenuto.some((item) =>
      item.righe.some((row) => row.some((part) => part.tipo === 'testo' && part.valore.trim())),
    )
    if (!hasText) {
      setError('Inserisci il testo del canto.')
      return
    }
    setSaving(true)
    try {
      const { error: saveError } = await supabase.rpc('salva_canto', {
        p_id: song.id,
        p_titolo: song.titolo,
        p_contenuto: song.contenuto,
      })
      if (saveError) throw saveError
      const empty = emptySong()
      setSong(empty)
      setSavedSong(empty)
      setEditorOpen(false)
      setMessage('Canto salvato.')
      try {
        await loadSongs()
      } catch (loadError) {
        setError(`Canto salvato, ma impossibile aggiornare l'elenco: ${loadError.message}`)
      }
    } catch (saveError) {
      setError(`Impossibile salvare il canto: ${saveError.message}`)
    } finally {
      setSaving(false)
    }
  }

  const { items: matches, counts, letters } = catalogResults(songs, { search, type, letter, sort })
  const first = songs.find((item) => item.id === comparison?.id)
  const second = songs.find((item) => item.id === comparison?.otherId)
  const suggestions = first ? songs.filter((item) => item.id !== first.id)
    .map((item) => ({ item, score: titleSimilarity(first.titolo, item.titolo) }))
    .sort((a, b) => b.score - a.score || a.item.titolo.localeCompare(b.item.titolo, 'it'))
    .slice(0, 3) : []

  function closeEditor() {
    if (JSON.stringify(song) !== JSON.stringify(savedSong) && !window.confirm('Abbandonare le modifiche non salvate?')) return
    const empty = emptySong()
    setSong(empty)
    setSavedSong(empty)
    setEditorOpen(false)
    setError('')
  }

  return (
    <section className="workspace-section" aria-labelledby="canti-title">
      <div className="section-heading">
        <div><p className="section-kicker">Gestione</p><h3 id="canti-title">Archivio canti</h3>
          <p>Trova un canto o aggiungine uno nuovo.</p></div>
        <button type="button" className="primary-button" disabled={saving} onClick={newSong}>Nuovo canto</button>
      </div>
      {error && <p className="mt-3 text-red-700" role="alert">{error}</p>}
      {message && <p className="mt-3" role="status">{message}</p>}
      <div className="catalog-layout">
        <div className="surface-card">
          <CatalogControls {...{ search, setSearch, type, setType, letter, setLetter, sort, setSort, counts, letters }} management />
          {loading && <p className="mt-3" role="status">Caricamento canti...</p>}
          {!loading && !error && songs.length === 0 && <p className="mt-3">Nessun canto presente. Aggiungi il primo canto o importa un PDF.</p>}
          {!loading && !error && songs.length > 0 && matches.length === 0 && <p className="mt-3">Nessun canto corrisponde alla ricerca.</p>}
          {!loading && matches.length > 0 && <p className="mt-3 text-sm text-slate-600">{matches.length} canti trovati</p>}
          <ul className="catalog-list" tabIndex={0} aria-label="Risultati archivio canti">
            {matches.map((item) => (
              <li key={item.id}>
                <span><button type="button" className="text-left font-semibold underline" onClick={() => setPreview(item)}>{item.titolo}</button><small>{item.canti_con_accordi ? 'Accordi' : 'Solo testo'} · {item.usageCount} libretti</small>{item.excerpt && <small>{item.excerpt}</small>}</span>
                <div className="flex flex-wrap justify-end gap-2">
                  <button type="button" className={buttonStyle} disabled={saving} onClick={() => editSong(item)}>Modifica<span className="sr-only"> {item.titolo}</span></button>
                  <button type="button" className={buttonStyle} disabled={saving} onClick={() => { setComparison({ id: item.id, otherId: '' }); setComparisonSearch('') }}>Confronta / Unisci<span className="sr-only"> {item.titolo}</span></button>
                  <button type="button" className={`${buttonStyle} text-red-700`} disabled={saving} onClick={() => deleteSong(item)}>Elimina<span className="sr-only"> {item.titolo}</span></button>
                </div>
              </li>
            ))}
          </ul>
        </div>
        {editorOpen && <form ref={editorRef} tabIndex={-1} aria-labelledby="song-editor-title" className="surface-card grid gap-4" onSubmit={save}>
        <fieldset className="grid gap-4" disabled={saving}>
        <div className="section-heading"><h4 id="song-editor-title" className="text-lg font-semibold">{song.id ? 'Modifica canto' : 'Nuovo canto'}</h4>
          <button type="button" className={buttonStyle} onClick={closeEditor}>Chiudi editor</button></div>
        <SongFields key={focusEditor} song={song} setSong={setSong} />
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="primary-button" disabled={saving || Boolean(editorContentError(song.contenuto, song.rawError))}>{saving ? 'Salvataggio...' : 'Salva canto'}</button>
        </div>
        </fieldset>
      </form>}
      </div>
      {preview && <SongPreview song={preview} onClose={() => setPreview(null)} />}
      {first && <section className="surface-card mt-4" aria-labelledby="compare-songs-title">
        <div className="section-heading">
          <h4 id="compare-songs-title" className="text-lg font-semibold">Confronta / Unisci: {first.titolo}</h4>
          <button type="button" className={buttonStyle} disabled={saving} onClick={() => setComparison(null)}>Chiudi</button>
        </div>
        <p className="mt-2 font-semibold">Suggerimenti</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {suggestions.map(({ item }) => <button key={item.id} type="button" className={buttonStyle} disabled={saving} onClick={() => setComparison({ id: first.id, otherId: item.id })}>{item.titolo} — {item.canti_con_accordi ? 'Con accordi' : 'Solo testo'} ({item.id.slice(0, 8)})</button>)}
        </div>
        <label className="mt-3 grid max-w-md gap-1">Cerca un altro canto
          <input className="input-control" type="search" value={comparisonSearch} onChange={(event) => setComparisonSearch(event.target.value)} />
        </label>
        {comparisonSearch.trim() && <div className="mt-2 flex flex-wrap gap-2">
          {songs.filter((item) => item.id !== first.id && matchesTitle(item.titolo, comparisonSearch)).map((item) =>
            <button key={item.id} type="button" className={buttonStyle} disabled={saving} onClick={() => setComparison({ id: first.id, otherId: item.id })}>{item.titolo} — {item.canti_con_accordi ? 'Con accordi' : 'Solo testo'} ({item.id.slice(0, 8)})</button>)}
        </div>}
        {usageError && <p className="mt-2 text-red-700" role="alert">{usageError}</p>}
        {second && !usage && !usageError && <p className="mt-2" role="status">Conteggio libretti...</p>}
        {second && usage && <SongComparison
          left={{ label: 'Canto A', titolo: first.titolo, contenuto: first.canti_con_accordi?.contenuto ?? first.contenuto, chords: Boolean(first.canti_con_accordi), usage: usage[0] }}
          right={{ label: 'Canto B', titolo: second.titolo, contenuto: second.canti_con_accordi?.contenuto ?? second.contenuto, chords: Boolean(second.canti_con_accordi), usage: usage[1] }}
          leftAction={<button type="button" className={buttonStyle} disabled={saving} onClick={() => mergeSongs(first, second)}>Tieni questo ed elimina l'altro</button>}
          rightAction={<button type="button" className={buttonStyle} disabled={saving} onClick={() => mergeSongs(second, first)}>Tieni questo ed elimina l'altro</button>} />}
      </section>}
    </section>
  )
}
