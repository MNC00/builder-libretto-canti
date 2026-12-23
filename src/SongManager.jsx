import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from './supabaseClient'
import SongFields, { section, editorContentError } from './SongFields'
import { useWorkStatus } from './WorkGuard'
import { fetchAllPages, matchesTitle } from './catalog'
import { deleteSongRecord } from './songApi'

const emptySong = () => ({ id: null, titolo: '', contenuto: [section()] })
const buttonStyle = 'rounded border border-slate-400 px-3 py-1 disabled:opacity-50'

async function fetchSongs() {
  return fetchAllPages((from, to) => supabase
    .from('canti_solo_testo')
    .select('id,titolo,contenuto,canti_con_accordi(contenuto)', { count: 'exact' })
    .order('titolo')
    .order('id')
    .range(from, to))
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
  const [editorOpen, setEditorOpen] = useState(false)
  const [focusEditor, setFocusEditor] = useState(0)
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

  const matches = songs.filter((item) => matchesTitle(item.titolo, search))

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
          <label className="grid gap-1 font-semibold">Cerca per titolo
            <input className="input-control" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cerca un canto" />
          </label>
          {loading && <p className="mt-3" role="status">Caricamento canti...</p>}
          {!loading && !error && songs.length === 0 && <p className="mt-3">Nessun canto presente. Aggiungi il primo canto o importa un PDF.</p>}
          {!loading && !error && songs.length > 0 && matches.length === 0 && <p className="mt-3">Nessun canto corrisponde alla ricerca.</p>}
          {!loading && matches.length > 0 && <p className="mt-3 text-sm text-slate-600">{matches.length} canti trovati</p>}
          <ul className="catalog-list">
            {matches.map((item) => (
              <li key={item.id}>
                <span><strong>{item.titolo}</strong><small>{item.canti_con_accordi ? 'Testo e accordi' : 'Solo testo'}</small></span>
                <div className="flex flex-wrap justify-end gap-2">
                  <button type="button" className={buttonStyle} disabled={saving} onClick={() => editSong(item)}>Modifica<span className="sr-only"> {item.titolo}</span></button>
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
    </section>
  )
}
