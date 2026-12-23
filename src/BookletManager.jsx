import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'

const button = 'rounded border border-slate-400 px-3 py-1 disabled:opacity-50'
const field = 'rounded border border-slate-400 px-3 py-2'
const emptyBooklet = () => ({ id: null, titolo_riga_1: '', titolo_riga_2: '', intestazione: '', nome_gruppo: '', pubblicato: false, canti: [] })

async function loadData() {
  const [booklets, songs] = await Promise.all([
    supabase.from('libretti').select('id,titolo_riga_1,titolo_riga_2,intestazione,nome_gruppo,pubblicato,libretto_canti(id,canto_id,posizione,versione)').order('created_at'),
    supabase.from('canti_solo_testo').select('id,titolo,canti_con_accordi(canto_id)').order('titolo'),
  ])
  if (booklets.error) throw booklets.error
  if (songs.error) throw songs.error
  return { booklets: booklets.data, songs: songs.data }
}

export default function BookletManager({ catalogVersion }) {
  const [data, setData] = useState({ booklets: [], songs: [] })
  const [booklet, setBooklet] = useState(emptyBooklet)
  const [baseline, setBaseline] = useState(emptyBooklet)
  const [chosenSong, setChosenSong] = useState('')
  const [version, setVersion] = useState('solo_testo')
  const [dragged, setDragged] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    loadData().then((result) => { if (active) setData(result) })
      .catch((failure) => { if (active) setError(`Impossibile caricare i libretti: ${failure.message}`) })
    return () => { active = false }
  }, [catalogVersion])

  function chooseBooklet(item) {
    if (JSON.stringify(booklet) !== JSON.stringify(baseline) && !window.confirm('Abbandonare le modifiche non salvate?')) return
    const selected = item ? {
      id: item.id, titolo_riga_1: item.titolo_riga_1, titolo_riga_2: item.titolo_riga_2,
      intestazione: item.intestazione, nome_gruppo: item.nome_gruppo, pubblicato: item.pubblicato,
      canti: [...item.libretto_canti].sort((a, b) => a.posizione - b.posizione)
        .map((entry) => ({ key: entry.id, id: entry.canto_id, versione: entry.versione })),
    } : emptyBooklet()
    setBooklet(selected)
    setBaseline(selected)
    setError('')
    setMessage('')
  }

  function addSong() {
    if (!chosenSong) { setError('Seleziona un canto.'); return }
    setBooklet((previous) => ({
      ...previous,
      canti: [...previous.canti, { key: crypto.randomUUID(), id: chosenSong, versione: version }],
    }))
    setError('')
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
        pubblicato: publish, canti: booklet.canti.map(({ id, versione }) => ({ id, versione })),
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

  const selected = data.songs.find((item) => item.id === chosenSong)
  return (
    <section className="mt-8 border-t border-slate-200 pt-6" aria-labelledby="booklets-title">
      <h3 id="booklets-title" className="text-xl font-semibold">Libretti</h3>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={button} disabled={busy} onClick={() => chooseBooklet(null)}>Nuovo libretto</button>
        {data.booklets.map((item) => <button type="button" className={button} disabled={busy} key={item.id} onClick={() => chooseBooklet(item)}>Modifica {item.titolo_riga_1}</button>)}
      </div>
      <fieldset className="mt-4 grid gap-3" disabled={busy}>
        <legend>{booklet.id ? 'Modifica libretto' : 'Nuovo libretto'}</legend>
        {[
          ['titolo_riga_1', 'Titolo, prima riga'], ['titolo_riga_2', 'Titolo, seconda riga'],
          ['intestazione', 'Luogo o evento'], ['nome_gruppo', 'Nome del gruppo'],
        ].map(([key, label]) => (
          <label className="grid gap-1" key={key}>{label}<input className={field} value={booklet[key]} onChange={(event) => setBooklet((previous) => ({ ...previous, [key]: event.target.value }))} /></label>
        ))}
        <label className="grid gap-1">Canto
          <select className={field} value={chosenSong} onChange={(event) => { setChosenSong(event.target.value); setVersion('solo_testo') }}>
            <option value="">Seleziona un canto</option>
            {data.songs.map((item) => <option key={item.id} value={item.id}>{item.titolo}</option>)}
          </select>
        </label>
        <label className="grid gap-1">Versione
          <select className={field} value={version} onChange={(event) => setVersion(event.target.value)}>
            <option value="solo_testo">Solo testo</option>
            {selected?.canti_con_accordi && <option value="con_accordi">Con accordi</option>}
          </select>
        </label>
        <button type="button" className={`${button} justify-self-start`} onClick={addSong}>Aggiungi canto al libretto</button>
        <ol className="grid gap-2">
          {booklet.canti.map((item, index) => (
            <li className="flex flex-wrap items-center gap-2 rounded border border-slate-200 p-2" key={item.key}
              draggable onDragStart={() => setDragged(index)} onDragEnd={() => setDragged(null)}
              onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); moveSong(dragged, index) }}>
              <span>{index + 1}. {data.songs.find((entry) => entry.id === item.id)?.titolo ?? 'Canto non disponibile'} ({item.versione === 'con_accordi' ? 'con accordi' : 'solo testo'})</span>
              <button type="button" className={button} aria-label={`Sposta su canto ${index + 1}`} onClick={() => moveSong(index, index - 1)} disabled={index === 0}>↑</button>
              <button type="button" className={button} aria-label={`Sposta giù canto ${index + 1}`} onClick={() => moveSong(index, index + 1)} disabled={index === booklet.canti.length - 1}>↓</button>
              <button type="button" className={button} onClick={() => setBooklet((previous) => ({ ...previous, canti: previous.canti.filter((_, position) => position !== index) }))}>Rimuovi canto {index + 1}</button>
            </li>
          ))}
        </ol>
        <p>Stato: {booklet.pubblicato ? 'pubblicato' : 'bozza'}</p>
        <div className="flex gap-2">
          <button type="button" className={button} onClick={() => save(booklet.pubblicato)}>Salva libretto</button>
          {!booklet.pubblicato && <button type="button" className={button} onClick={() => save(true)}>Pubblica libretto</button>}
        </div>
      </fieldset>
      {error && <p className="mt-3 text-red-700" role="alert">{error}</p>}
      {message && <p className="mt-3" role="status">{message}</p>}
    </section>
  )
}
