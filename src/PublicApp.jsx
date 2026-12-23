import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import SongContent from './SongContent'
import PrintBooklet from './PrintBooklet'
import { createBookletModel } from './bookletModel'

const button = 'rounded border border-slate-400 px-3 py-1'

function usePage() {
  const [hash, setHash] = useState(window.location.hash)
  useEffect(() => {
    const change = () => setHash(window.location.hash)
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  return hash
}

function PublicHome() {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    supabase.from('libretti').select('id,titolo_riga_1,titolo_riga_2,intestazione').eq('pubblicato', true).order('titolo_riga_1')
      .then(({ data, error: failure }) => {
        if (!active) return
        if (failure) setError(`Impossibile caricare i libretti: ${failure.message}`)
        else setItems(data)
      })
      .catch((failure) => { if (active) setError(`Impossibile caricare i libretti: ${failure.message}`) })
    return () => { active = false }
  }, [])
  return (
    <section className="mt-8">
      <h2 className="text-xl font-semibold">Libretti pubblicati</h2>
      <a className="mt-3 inline-block underline" href="#/archivio">Consulta l'archivio generale</a>
      {error && <p className="mt-3 text-red-700" role="alert">{error}</p>}
      {!items && !error && <p className="mt-3">Caricamento...</p>}
      {items?.length === 0 && <p className="mt-3">Nessun libretto pubblicato.</p>}
      <ul className="mt-4 grid gap-3">
        {items?.map((item) => <li key={item.id}><a className="underline" href={`#/libretto/${item.id}`}>{item.titolo_riga_1} {item.titolo_riga_2}</a> {item.intestazione}</li>)}
      </ul>
    </section>
  )
}

function Archive() {
  const [items, setItems] = useState(null)
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    supabase.from('canti_solo_testo').select('id,titolo,contenuto').order('titolo')
      .then(({ data, error: failure }) => {
        if (!active) return
        if (failure) setError(`Impossibile caricare l'archivio: ${failure.message}`)
        else setItems(data)
      })
      .catch((failure) => { if (active) setError(`Impossibile caricare l'archivio: ${failure.message}`) })
    return () => { active = false }
  }, [])
  return (
    <section className="mt-8">
      <a href="#" className="underline">Torna ai libretti</a>
      <h2 className="mt-4 text-xl font-semibold">Archivio generale</h2>
      <label className="mt-3 grid gap-1">Cerca un canto<input className="rounded border border-slate-400 px-3 py-2" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
      {error && <p className="mt-3 text-red-700" role="alert">{error}</p>}
      {!items && !error && <p className="mt-3">Caricamento...</p>}
      {items?.filter((item) => item.titolo.toLocaleLowerCase('it-IT').includes(search.toLocaleLowerCase('it-IT'))).map((item) => (
        <details className="mt-4 rounded border border-slate-200 p-3" key={item.id}>
          <summary className="font-semibold">{item.titolo}</summary>
          <div className="mt-3"><SongContent content={item.contenuto} showChords={false} /></div>
        </details>
      ))}
    </section>
  )
}

function Reader({ id }) {
  const [booklet, setBooklet] = useState(null)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [fontSize, setFontSize] = useState(16)
  const [showChords, setShowChords] = useState(true)
  const [exportError, setExportError] = useState('')
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    let active = true
    setBooklet(null)
    setError('')
    supabase.from('libretti').select('id,titolo_riga_1,titolo_riga_2,intestazione,nome_gruppo,libretto_canti(id,posizione,versione,canti_solo_testo(id,titolo,contenuto,canti_con_accordi(contenuto)))')
      .eq('id', id).eq('pubblicato', true).maybeSingle()
      .then(({ data, error: failure }) => {
        if (!active) return
        if (failure) setError(`Impossibile caricare il libretto: ${failure.message}`)
        else if (!data) setError('Libretto pubblicato non trovato.')
        else setBooklet(data)
      })
      .catch((failure) => { if (active) setError(`Impossibile caricare il libretto: ${failure.message}`) })
    return () => { active = false }
  }, [id])

  if (error) return <p className="mt-8 text-red-700" role="alert">{error}</p>
  if (!booklet) return <p className="mt-8">Caricamento...</p>
  let printModel
  try {
    printModel = createBookletModel(booklet, showChords)
  } catch (failure) {
    return <p className="mt-8 text-red-700" role="alert">{failure.message}</p>
  }
  const entries = [...booklet.libretto_canti].sort((a, b) => a.posizione - b.posizione)
  const matches = entries.filter((entry) => entry.canti_solo_testo.titolo.toLocaleLowerCase('it-IT').includes(search.toLocaleLowerCase('it-IT')))
  async function exportPdf() {
    setExportError('')
    setExporting(true)
    try {
      const { downloadPdf } = await import('./downloadPdf')
      await downloadPdf(printModel)
    } catch (failure) {
      setExportError(`Impossibile generare il PDF: ${failure.message}`)
    } finally {
      setExporting(false)
    }
  }
  return (
    <section className="mt-8">
      <a href="#" className="underline">Torna ai libretti</a>
      <header className="mt-4">
        <p>{booklet.intestazione}</p>
        <h2 className="text-2xl font-bold">{booklet.titolo_riga_1}<br />{booklet.titolo_riga_2}</h2>
        <p>{booklet.nome_gruppo}</p>
      </header>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className="grid gap-1">Cerca un canto<input className="rounded border border-slate-400 px-3 py-2" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <button type="button" className={button} onClick={() => setFontSize((value) => Math.max(12, value - 2))} aria-label="Riduci dimensione testo">A−</button>
        <button type="button" className={button} onClick={() => setFontSize((value) => Math.min(28, value + 2))} aria-label="Aumenta dimensione testo">A+</button>
        <label className="flex items-center gap-2"><input type="checkbox" checked={showChords} onChange={(event) => setShowChords(event.target.checked)} />Mostra accordi</label>
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" className={button} onClick={exportPdf} disabled={exporting}>{exporting ? 'Generazione PDF...' : 'Scarica PDF'}</button>
        <button type="button" className={button} onClick={() => window.print()}>Stampa Libretto</button>
      </div>
      {exportError && <p className="mt-3 text-red-700" role="alert">{exportError}</p>}
      <nav className="mt-6" aria-label="Indice del libretto">
        <h3 className="font-semibold">Indice</h3>
        <ul className="mt-2 grid gap-1">
          {matches.map((entry) => <li key={entry.id}><button className="text-left underline" type="button" onClick={() => document.getElementById(`song-${entry.id}`)?.scrollIntoView()}>{entry.posizione}. {entry.canti_solo_testo.titolo}</button></li>)}
        </ul>
      </nav>
      <div className="mt-8" style={{ fontSize }}>
        {matches.map((entry) => {
          const song = entry.canti_solo_testo
          const withChords = showChords && entry.versione === 'con_accordi'
          const content = withChords ? song.canti_con_accordi?.contenuto : song.contenuto
          return (
            <article id={`song-${entry.id}`} key={entry.id} className="mb-8">
              <h3 className="mb-3 font-bold">{entry.posizione}. {song.titolo.toLocaleUpperCase('it-IT')}</h3>
              {content ? <SongContent content={content} showChords={withChords} /> : <p role="alert">Versione con accordi non disponibile.</p>}
            </article>
          )
        })}
      </div>
      <PrintBooklet model={printModel} />
    </section>
  )
}

export default function PublicApp() {
  const hash = usePage()
  const match = hash.match(/^#\/libretto\/([0-9a-f-]+)$/iu)
  if (match) return <Reader id={match[1]} />
  if (hash === '#/archivio') return <Archive />
  return <PublicHome />
}
