import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import SongContent from './SongContent'
import PrintBooklet from './PrintBooklet'
import ExportControls from './ExportControls'
import { createBookletModel } from './bookletModel'
import { fetchAllPages, matchesTitle } from './catalog'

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
    fetchAllPages((from, to) => supabase.from('libretti')
      .select('id,titolo_riga_1,titolo_riga_2,intestazione', { count: 'exact' })
      .eq('pubblicato', true).order('titolo_riga_1').order('id').range(from, to))
      .then((data) => { if (active) setItems(data) })
      .catch((failure) => { if (active) setError(`Impossibile caricare i libretti: ${failure.message}`) })
    return () => { active = false }
  }, [])
  return (
    <section className="workspace-section">
      <div className="home-hero">
        <div>
          <p className="section-kicker">La nostra raccolta</p>
          <h2>Cantiamo insieme</h2>
          <p>Esplora i libretti del gruppo o trova un canto nell'archivio.</p>
          <a className="primary-button inline-block" href="#/archivio">Esplora l'archivio <span aria-hidden="true">→</span></a>
        </div>
      </div>
      <div className="section-heading mt-8">
        <div><p className="section-kicker">Da sfogliare</p><h2>Libretti pubblicati</h2><p>Apri un libretto per leggerlo, stamparlo o scaricarlo.</p></div>
      </div>
      {error && <p className="mt-3 text-red-700" role="alert">{error}</p>}
      {!items && !error && <p className="mt-3" role="status">Caricamento libretti...</p>}
      {items?.length === 0 && <p className="surface-card">Non ci sono ancora libretti pubblicati. Intanto puoi consultare l'archivio dei canti.</p>}
      <ul className="booklet-grid">
        {items?.map((item) => <li key={item.id}><a className="booklet-card" href={`#/libretto/${item.id}`}><span className="section-kicker">Libretto</span><strong>{item.titolo_riga_1} {item.titolo_riga_2}</strong><span>{item.intestazione}</span><span className="booklet-link">Apri libretto →</span></a></li>)}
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
    fetchAllPages((from, to) => supabase.from('canti_solo_testo').select('id,titolo,contenuto', { count: 'exact' }).order('titolo').order('id').range(from, to))
      .then((data) => { if (active) setItems(data) })
      .catch((failure) => { if (active) setError(`Impossibile caricare l'archivio: ${failure.message}`) })
    return () => { active = false }
  }, [])
  const matches = items?.filter((item) => matchesTitle(item.titolo, search))
  return (
    <section className="workspace-section">
      <a href="#" className="back-link">← Torna ai libretti</a>
      <div className="section-heading mt-5"><div><p className="section-kicker">La raccolta</p><h2>Archivio generale</h2><p>Cerca un canto e aprilo per leggere il testo.</p></div></div>
      <div className="surface-card">
      <label className="grid gap-1 font-semibold">Cerca un canto<input type="search" className="input-control" placeholder="Cerca per titolo" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
      {error && <p className="mt-3 text-red-700" role="alert">{error}</p>}
      {!items && !error && <p className="mt-3" role="status">Caricamento archivio...</p>}
      {items?.length === 0 && <p className="mt-3">L'archivio non contiene ancora canti.</p>}
      {items?.length > 0 && matches.length === 0 && <p className="mt-3">Nessun canto corrisponde alla ricerca.</p>}
      {matches?.length > 0 && <p className="mt-3 text-sm text-slate-600">{matches.length} canti trovati</p>}
      {matches?.map((item) => (
        <details className="song-disclosure" key={item.id}>
          <summary>{item.titolo}</summary>
          <div className="mt-3"><SongContent content={item.contenuto} showChords={false} /></div>
        </details>
      ))}
      </div>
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
  const [exportOptions, setExportOptions] = useState(false)
  const [exportFormat, setExportFormat] = useState('a4')

  useEffect(() => {
    let active = true
    setBooklet(null)
    setError('')
    supabase.from('libretti').select('id,titolo_riga_1,titolo_riga_2,intestazione,nome_gruppo,per_musicisti,libretto_canti(id,posizione,versione,canti_solo_testo(id,titolo,contenuto,canti_con_accordi(contenuto)))')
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
  async function exportPdf(action) {
    setExportError('')
    if (action === 'print' && exportFormat === 'a4') {
      window.print()
      return
    }
    let target
    if (action === 'print') {
      target = window.open('', '_blank')
      if (!target) {
        setExportError('Impossibile aprire la finestra di stampa. Consenti i popup oppure scarica il PDF.')
        return
      }
      target.opener = null
    }
    setExporting(true)
    try {
      const { downloadPdf, openPdf } = await import('./downloadPdf')
      if (target) await openPdf(printModel, exportFormat, target)
      else await downloadPdf(printModel, exportFormat)
    } catch (failure) {
      if (target && !target.closed) target.close()
      setExportError(`Impossibile generare il PDF: ${failure.message}`)
    } finally {
      setExporting(false)
    }
  }
  return (
    <section className="workspace-section">
      <a href="#" className="back-link">← Torna ai libretti</a>
      <header className="reader-heading">
        <p className="section-kicker">{booklet.intestazione || 'Libretto'}</p>
        <h2>{booklet.titolo_riga_1}<br />{booklet.titolo_riga_2}</h2>
        <p>{booklet.nome_gruppo}</p>
      </header>
      <div className="reader-toolbar">
        <div className="flex flex-wrap items-end gap-3">
          <label className="grid gap-1">Cerca un canto<input type="search" className="input-control" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
          <button type="button" className={button} onClick={() => setFontSize((value) => Math.max(12, value - 2))} aria-label="Riduci dimensione testo">A−</button>
          <button type="button" className={button} onClick={() => setFontSize((value) => Math.min(28, value + 2))} aria-label="Aumenta dimensione testo">A+</button>
          <label className="flex items-center gap-2"><input type="checkbox" checked={showChords} onChange={(event) => setShowChords(event.target.checked)} />Mostra accordi</label>
        </div>
        <ExportControls open={exportOptions} onToggle={() => setExportOptions(!exportOptions)} format={exportFormat} onFormat={setExportFormat} onExport={exportPdf} exporting={exporting} />
      </div>
      {exportError && <p className="mt-3 text-red-700" role="alert">{exportError}</p>}
      {matches.length === 0 && <p className="mt-4">Nessun canto corrisponde alla ricerca.</p>}
      <div className="reader-layout">
      <nav className="surface-card reader-index" aria-label="Indice del libretto">
        <h3 className="font-semibold">Indice <span className="text-sm font-normal text-slate-600">({matches.length})</span></h3>
        <ul className="mt-3 grid gap-2">
          {matches.map((entry) => <li key={entry.id}><button className="text-left underline" type="button" onClick={() => document.getElementById(`song-${entry.id}`)?.scrollIntoView()}>{entry.posizione}. {entry.canti_solo_testo.titolo}</button></li>)}
        </ul>
      </nav>
      <div className="surface-card reader-songs" style={{ fontSize }}>
        {matches.map((entry) => {
          const song = entry.canti_solo_testo
          const withChords = showChords && booklet.per_musicisti && Boolean(song.canti_con_accordi)
          const content = withChords ? song.canti_con_accordi?.contenuto : song.contenuto
          return (
            <article id={`song-${entry.id}`} key={entry.id} className="mb-8">
              <h3 className="mb-3 font-bold">{entry.posizione}. {song.titolo.toLocaleUpperCase('it-IT')}</h3>
              {content ? <SongContent content={content} showChords={withChords} /> : <p role="alert">Versione con accordi non disponibile.</p>}
            </article>
          )
        })}
      </div>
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
