import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import { useWorkStatus } from './WorkGuard'
import { fetchAllPages, matchesTitle } from './catalog'
import { deleteBookletRecord } from './bookletApi'
import { bookletSongOptions, convertBookletSongs, copyBookletPayload, formatBookletRemovalConfirmation } from './bookletModel'
import QrButton from './QrButton'

const button = 'rounded border border-slate-400 px-3 py-1 disabled:opacity-50'
const field = 'rounded border border-slate-400 px-3 py-2'
const emptyBooklet = () => ({ id: null, titolo_riga_1: '', titolo_riga_2: '', intestazione: '', nome_gruppo: '', pubblicato: false, modalita: 'solo_testo', canti: [] })

function loadSongs() {
  return fetchAllPages((from, to) => supabase.from('canti_solo_testo').select('id,titolo,canti_con_accordi(canto_id)', { count: 'exact' }).order('titolo').order('id').range(from, to))
}

async function loadData() {
  const [booklets, songs] = await Promise.all([
    fetchAllPages((from, to) => supabase.from('libretti').select('id,titolo_riga_1,titolo_riga_2,intestazione,nome_gruppo,pubblicato,modalita,libretto_canti(id,canto_id,posizione,versione,momento)', { count: 'exact' }).order('created_at').order('id').range(from, to)),
    loadSongs(),
  ])
  return { booklets, songs }
}

export default function BookletManager({ catalogVersion }) {
  const [data, setData] = useState({ booklets: [], songs: [] })
  const [booklet, setBooklet] = useState(emptyBooklet)
  const [baseline, setBaseline] = useState(emptyBooklet)
  const [selectedSongs, setSelectedSongs] = useState([])
  const [search, setSearch] = useState('')
  const [editorOpen, setEditorOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [dragged, setDragged] = useState(null)
  const [busy, setBusy] = useState(false)
  const [checkingMode, setCheckingMode] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const dirty = JSON.stringify(booklet) !== JSON.stringify(baseline) || selectedSongs.length > 0
  useWorkStatus('booklet', dirty, busy)

  useEffect(() => {
    let active = true
    setLoading(true)
    loadData().then((result) => { if (active) setData(result) })
      .catch((failure) => { if (active) setError(`Impossibile caricare i libretti: ${failure.message}`) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [catalogVersion])

  function chooseBooklet(item) {
    if (dirty && !window.confirm('Abbandonare le modifiche non salvate?')) return
    const selected = item ? {
      id: item.id, titolo_riga_1: item.titolo_riga_1, titolo_riga_2: item.titolo_riga_2,
      intestazione: item.intestazione, nome_gruppo: item.nome_gruppo, pubblicato: item.pubblicato, modalita: item.modalita,
      canti: [...item.libretto_canti].sort((a, b) => a.posizione - b.posizione)
        .map((entry) => ({
          key: entry.id, id: entry.canto_id, momento: entry.momento ?? '',
          versione: item.modalita === 'musicisti' && data.songs.find((song) => song.id === entry.canto_id)?.canti_con_accordi
            ? 'con_accordi' : entry.versione,
        })),
    } : emptyBooklet()
    setBooklet(selected)
    setBaseline(selected)
    setSelectedSongs([])
    setSearch('')
    setEditorOpen(true)
    setError('')
    setMessage('')
  }

  function addSongs() {
    if (!selectedSongs.length) { setError('Seleziona almeno un canto.'); return }
    setBooklet((previous) => ({
      ...previous,
      canti: [...previous.canti, ...selectedSongs.map(({ id, versione }) => ({ key: crypto.randomUUID(), id, versione, momento: '' }))],
    }))
    setSelectedSongs([])
    setError('')
  }

  async function changeMode(mode) {
    if (mode === 'misto' || booklet.canti.length === 0) {
      setBooklet((previous) => ({ ...previous, modalita: mode }))
      setSelectedSongs([])
      return
    }
    setBusy(true)
    setCheckingMode(true)
    setError('')
    try {
      const songs = await loadSongs()
      const converted = convertBookletSongs(booklet.canti, songs, mode)
      if (converted.removed.length && !window.confirm(formatBookletRemovalConfirmation(converted.removed, songs, data.songs, mode))) return
      setData((previous) => ({ ...previous, songs }))
      setBooklet((previous) => ({ ...previous, modalita: mode, canti: converted.songs }))
      setSelectedSongs([])
    } catch (failure) {
      setError(`Impossibile verificare le versioni dei canti: ${failure.message}`)
    } finally {
      setCheckingMode(false)
      setBusy(false)
    }
  }

  function closeEditor() {
    if (dirty && !window.confirm('Abbandonare le modifiche non salvate?')) return
    const empty = emptyBooklet()
    setBooklet(empty)
    setBaseline(empty)
    setEditorOpen(false)
    setSelectedSongs([])
    setError('')
  }

  async function deleteBooklet(item) {
    const title = `${item.titolo_riga_1} ${item.titolo_riga_2}`
    const publication = item.pubblicato ? ' È pubblicato e non sarà più accessibile pubblicamente.' : ''
    const draft = booklet.id === item.id && dirty ? ' Le modifiche non salvate andranno perse.' : ''
    if (!window.confirm(`Eliminare definitivamente «${title}»?${publication}${draft} I canti resteranno nell'archivio.`)) return
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await deleteBookletRecord(supabase, item.id)
      setData((previous) => ({ ...previous, booklets: previous.booklets.filter((entry) => entry.id !== item.id) }))
      if (booklet.id === item.id) {
        const empty = emptyBooklet()
        setBooklet(empty)
        setBaseline(empty)
        setEditorOpen(false)
        setSelectedSongs([])
      }
      setMessage('Libretto eliminato. I canti sono ancora nell’archivio.')
    } catch (failure) {
      setError(`Impossibile confermare l'eliminazione: ${failure.message}`)
    } finally {
      setBusy(false)
    }
  }

  async function duplicateBooklet(item) {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const { data: id, error: failure } = await supabase.rpc('salva_libretto', { p_id: null, p_dati: copyBookletPayload(item) })
      if (failure) throw failure
      if (!id) throw new Error('Creazione della copia non confermata.')
      setMessage('Copia salvata come bozza.')
      try { setData(await loadData()) }
      catch (failure) { setError(`Copia salvata, ma elenco non aggiornato: ${failure.message}`) }
    } catch (failure) {
      setError(`Impossibile duplicare il libretto: ${failure.message}`)
    } finally {
      setBusy(false)
    }
  }

  function moveSong(from, to) {
    if (from === null || from === to || to < 0 || to >= booklet.canti.length) return
    setBooklet((previous) => {
      const songs = [...previous.canti]
      const [moved] = songs.splice(from, 1)
      songs.splice(to, 0, moved)
      return { ...previous, canti: songs }
    })
    setDragged(null)
  }

  async function save(publish) {
    setError('')
    setMessage('')
    if (!booklet.titolo_riga_1.trim() || !booklet.titolo_riga_2.trim()) {
      setError('Inserisci entrambe le righe del titolo.')
      return
    }
    setBusy(true)
    try {
      const payload = {
        titolo_riga_1: booklet.titolo_riga_1, titolo_riga_2: booklet.titolo_riga_2,
        intestazione: booklet.intestazione, nome_gruppo: booklet.nome_gruppo,
        pubblicato: publish, modalita: booklet.modalita,
        canti: booklet.canti.map(({ id, versione, momento }) => ({ id, versione, momento })),
      }
      const { data: id, error: saveError } = await supabase.rpc('salva_libretto', { p_id: booklet.id, p_dati: payload })
      if (saveError) throw saveError
      const saved = { ...booklet, id, pubblicato: publish }
      setBooklet(saved)
      setBaseline(saved)
      setMessage(publish ? 'Libretto pubblicato.' : 'Libretto salvato.')
      try { setData(await loadData()) }
      catch (failure) { setError(`Libretto salvato, ma elenco non aggiornato: ${failure.message}`) }
    } catch (failure) {
      setError(`Impossibile salvare il libretto: ${failure.message}`)
    } finally {
      setBusy(false)
    }
  }

  const matches = bookletSongOptions(data.songs.filter((item) => matchesTitle(item.titolo, search)), booklet.modalita)
  return (
    <section className="workspace-section" aria-labelledby="booklets-title">
      <div className="section-heading">
        <div><p className="section-kicker">Gestione</p><h3 id="booklets-title">Libretti</h3><p>Componi, riordina e pubblica le tue raccolte.</p></div>
        <button type="button" className="primary-button" disabled={busy || loading} onClick={() => chooseBooklet(null)}>Nuovo libretto</button>
      </div>
      {error && <p className="mb-3 text-red-700" role="alert">{error}</p>}
      {message && <p className="mb-3" role="status">{message}</p>}
      {loading && <p role="status">Caricamento libretti...</p>}
      {!loading && !error && !data.booklets.length && <p className="surface-card">Non ci sono libretti. Creane uno per iniziare.</p>}
      {data.booklets.length > 0 && <ul className="booklet-grid" tabIndex={0} aria-label="Libretti in gestione">
        {data.booklets.map((item) => <li className="surface-card" key={item.id}>
          <p className="section-kicker">{item.pubblicato ? 'Pubblicato' : 'Bozza'}</p>
          <h4 className="text-lg font-semibold">{item.titolo_riga_1} {item.titolo_riga_2}</h4>
          <p className="mt-1 text-sm text-slate-600">{item.intestazione}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className={button} disabled={busy} onClick={() => chooseBooklet(item)}>Modifica<span className="sr-only"> {item.titolo_riga_1}</span></button>
            <button type="button" className={button} disabled={busy} onClick={() => duplicateBooklet(item)}>Duplica<span className="sr-only"> {item.titolo_riga_1}</span></button>
            {item.pubblicato && <QrButton id={item.id} />}
            <button type="button" className={`${button} text-red-700`} disabled={busy} onClick={() => deleteBooklet(item)}>Elimina<span className="sr-only"> {item.titolo_riga_1}</span></button>
          </div>
        </li>)}
      </ul>}
      {editorOpen && <fieldset className="surface-card mt-5 grid gap-4" disabled={busy}>
        <legend className="sr-only">{booklet.id ? 'Modifica libretto' : 'Nuovo libretto'}</legend>
        <div className="section-heading"><h4 className="text-xl font-semibold">{booklet.id ? 'Modifica libretto' : 'Nuovo libretto'}</h4>
          <button type="button" className={button} onClick={closeEditor}>Chiudi editor</button></div>
        {[
          ['titolo_riga_1', 'Titolo, prima riga'], ['titolo_riga_2', 'Titolo, seconda riga'],
          ['intestazione', 'Luogo o evento'], ['nome_gruppo', 'Nome del gruppo'],
        ].map(([key, label]) => (
          <label className="grid gap-1" key={key}>{label}<input className={field} value={booklet[key]} onChange={(event) => setBooklet((previous) => ({ ...previous, [key]: event.target.value }))} /></label>
        ))}
        <fieldset className="grid gap-2">
          <legend className="font-semibold">Tipo di libretto</legend>
          {checkingMode && <p role="status">Verifica delle versioni dei canti...</p>}
          {[
            ['solo_testo', 'Libretto con solo testi'],
            ['musicisti', 'Libretto per musicisti'],
            ['misto', 'Libretto misto'],
          ].map(([value, label]) => <label className="flex items-center gap-2" key={value}>
            <input type="radio" name="booklet-mode" value={value} checked={booklet.modalita === value} onChange={() => changeMode(value)} />
            {label}
          </label>)}
        </fieldset>
        <div className="song-picker">
          <h5 className="font-semibold">Aggiungi canti</h5>
          <p className="text-sm text-slate-600">Seleziona una o più versioni dei canti.</p>
          <label className="mt-3 grid gap-1">Cerca canti
            <input type="search" className="input-control" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cerca per titolo" />
          </label>
          {matches.length === 0 && <p className="mt-3">{data.songs.length ? 'Nessun canto corrisponde alla ricerca.' : 'Nessun canto disponibile.'}</p>}
          <ul className="picker-list" tabIndex={0} aria-label="Canti disponibili">
            {matches.map((item) => <li key={`${item.id}:${item.versione}`}><label>
              <input type="checkbox" checked={selectedSongs.some((selected) => selected.id === item.id && selected.versione === item.versione)} onChange={(event) => {
                const checked = event.target.checked
                setSelectedSongs((previous) => checked ? [...previous, { id: item.id, versione: item.versione }] : previous.filter((selected) => selected.id !== item.id || selected.versione !== item.versione))
              }} />
              <span>{item.titolo}<small>{item.versione === 'con_accordi' ? 'Con accordi' : 'Solo testo'}</small></span>
            </label></li>)}
          </ul>
          <button type="button" className={`${button} mt-3`} disabled={!selectedSongs.length} onClick={addSongs}>Aggiungi selezionati ({selectedSongs.length})</button>
        </div>
        <h5 className="font-semibold">Canti nel libretto ({booklet.canti.length})</h5>
        {booklet.canti.length === 0 && <p className="text-sm text-slate-600">Seleziona i canti dall'archivio qui sopra.</p>}
        <ol className="booklet-order grid gap-2" tabIndex={0} aria-label="Scaletta del libretto">
          {booklet.canti.map((item, index) => (
            <li className="flex flex-wrap items-center gap-2 rounded border border-slate-200 p-2" key={item.key}
              draggable onDragStart={() => setDragged(index)} onDragEnd={() => setDragged(null)}
              onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); moveSong(dragged, index) }}>
              <span>{index + 1}. {data.songs.find((entry) => entry.id === item.id)?.titolo ?? 'Canto non disponibile'}</span>
              <span className="rounded bg-slate-100 px-2 py-1 text-sm">{item.versione === 'con_accordi' ? 'Con accordi' : 'Solo testo'}</span>
              <label className="grid gap-1 text-sm">Momento
                <input className={field} value={item.momento} onChange={(event) => {
                  const momento = event.target.value
                  setBooklet((previous) => ({ ...previous, canti: previous.canti.map((entry) => entry.key === item.key ? { ...entry, momento } : entry) }))
                }} />
              </label>
              <button type="button" className={button} aria-label={`Sposta su canto ${index + 1}`} onClick={() => moveSong(index, index - 1)} disabled={index === 0}>↑</button>
              <button type="button" className={button} aria-label={`Sposta giù canto ${index + 1}`} onClick={() => moveSong(index, index + 1)} disabled={index === booklet.canti.length - 1}>↓</button>
              <button type="button" className={button} onClick={() => setBooklet((previous) => ({ ...previous, canti: previous.canti.filter((_, position) => position !== index) }))}>Rimuovi canto {index + 1}</button>
            </li>
          ))}
        </ol>
        <p>Stato: {booklet.pubblicato ? 'pubblicato' : 'bozza'}</p>
        <div className="flex gap-2">
          <button type="button" className="primary-button" onClick={() => save(booklet.pubblicato)}>Salva libretto</button>
          {!booklet.pubblicato && <button type="button" className={button} onClick={() => save(true)}>Pubblica libretto</button>}
        </div>
      </fieldset>}
    </section>
  )
}
