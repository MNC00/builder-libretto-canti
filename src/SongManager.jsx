import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import SongFields, { section } from './SongFields'

const emptySong = () => ({ id: null, titolo: '', contenuto: [section()] })
const buttonStyle = 'rounded border border-slate-400 px-3 py-1 disabled:opacity-50'

async function fetchSongs() {
  const { data, error } = await supabase
    .from('canti_solo_testo')
    .select('id,titolo,contenuto,canti_con_accordi(contenuto)')
    .order('titolo')
  if (error) throw error
  return data
}

export default function SongManager({ catalogVersion }) {
  const [songs, setSongs] = useState([])
  const [song, setSong] = useState(emptySong)
  const [savedSong, setSavedSong] = useState(emptySong)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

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
    setError('')
    setMessage('')
  }

  function newSong() {
    if (JSON.stringify(song) !== JSON.stringify(savedSong) && !window.confirm('Abbandonare le modifiche non salvate?')) return
    const empty = emptySong()
    setSong(empty)
    setSavedSong(empty)
    setError('')
    setMessage('')
  }

  async function save(event) {
    event.preventDefault()
    setError('')
    setMessage('')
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

  return (
    <section className="mt-8 border-t border-slate-200 pt-6" aria-labelledby="canti-title">
      <h3 id="canti-title" className="text-xl font-semibold">Archivio canti</h3>
      {loading && <p className="mt-2">Caricamento canti...</p>}
      {!loading && songs.length === 0 && !error && <p className="mt-2">Nessun canto presente.</p>}
      <ul className="mt-3 flex flex-wrap gap-2">
        {songs.map((item) => (
          <li key={item.id}>
            <button type="button" className={buttonStyle} disabled={saving} onClick={() => editSong(item)}>Modifica {item.titolo}</button>
          </li>
        ))}
      </ul>
      <form className="mt-6 grid gap-4" onSubmit={save}>
        <fieldset className="grid gap-4" disabled={saving}>
        <h4 className="text-lg font-semibold">{song.id ? 'Modifica canto' : 'Nuovo canto'}</h4>
        <SongFields song={song} setSong={setSong} />
        <div className="flex flex-wrap gap-2">
          <button type="button" className={buttonStyle} onClick={newSong}>Nuovo canto</button>
          <button type="submit" className="rounded bg-slate-800 px-4 py-2 text-white disabled:opacity-50" disabled={saving}>{saving ? 'Salvataggio...' : 'Salva canto'}</button>
        </div>
        {error && <p className="text-red-700" role="alert">{error}</p>}
        {message && <p role="status">{message}</p>}
        </fieldset>
      </form>
    </section>
  )
}
