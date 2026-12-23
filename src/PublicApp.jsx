import { useEffect, useRef, useState } from 'react'
import { supabase } from './supabaseClient'
import SongContent from './SongContent'
import PrintBooklet from './PrintBooklet'
import ExportControls from './ExportControls'
import { createBookletModel } from './bookletModel'
import { catalogResults, fetchAllPages, fetchCatalog } from './catalog'
import CatalogControls from './CatalogControls'
import QrButton from './QrButton'
import { keepScreenAwake, startAutoScroll } from './stageMode'
import { defaultCoverFonts } from './printOptions'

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
      <ul className="booklet-grid" tabIndex={0} aria-label="Libretti pubblicati">
        {items?.map((item) => <li key={item.id}><a className="booklet-card" href={`#/libretto/${item.id}`}><span className="section-kicker">Libretto</span><strong>{item.titolo_riga_1} {item.titolo_riga_2}</strong><span>{item.intestazione}</span><span className="booklet-link">Apri libretto →</span></a><div className="mt-2"><QrButton id={item.id} /></div></li>)}
      </ul>
    </section>
  )
}

function Archive() {
  const [items, setItems] = useState(null)
  const [search, setSearch] = useState('')
  const [type, setType] = useState('all')
  const [letter, setLetter] = useState('')
  const [sort, setSort] = useState('title')
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    fetchCatalog(supabase, true)
      .then((data) => { if (active) setItems(data) })
      .catch((failure) => { if (active) setError(`Impossibile caricare l'archivio: ${failure.message}`) })
    return () => { active = false }
  }, [])
  const { items: matches, counts, letters } = catalogResults(items ?? [], { search, type, letter, sort })
  return (
    <section className="workspace-section">
      <a href="#" className="back-link">← Torna ai libretti</a>
      <div className="section-heading mt-5"><div><p className="section-kicker">La raccolta</p><h2>Archivio generale</h2><p>Cerca un canto e aprilo per leggere il testo.</p></div></div>
      <div className="surface-card">
      <CatalogControls {...{ search, setSearch, type, setType, letter, setLetter, sort, setSort, counts, letters }} />
      {error && <p className="mt-3 text-red-700" role="alert">{error}</p>}
      {!items && !error && <p className="mt-3" role="status">Caricamento archivio...</p>}
      {items?.length === 0 && <p className="mt-3">L'archivio non contiene ancora canti.</p>}
      {items?.length > 0 && matches.length === 0 && <p className="mt-3">Nessun canto corrisponde alla ricerca.</p>}
      {matches?.length > 0 && <p className="mt-3 text-sm text-slate-600">{matches.length} canti trovati</p>}
      {matches.map((item) => (
        <details className="song-disclosure" key={item.id}>
          <summary>{item.titolo} <span className="text-sm">· {item.canti_con_accordi ? 'Accordi' : 'Solo testo'} · {item.usageCount} libretti</span></summary>
          {item.excerpt && <p className="mt-2 text-sm text-slate-600">{item.excerpt}</p>}
          <div className="song-preview-scroll mt-3" tabIndex={0} role="region" aria-label={`Testo ${item.titolo}`}><SongContent content={item.contenuto} showChords={false} /></div>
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
  const [transpose, setTranspose] = useState(0)
  const [stage, setStage] = useState(false)
  const [stageDark, setStageDark] = useState(false)
  const [scrollSpeed, setScrollSpeed] = useState(0)
  const [exportError, setExportError] = useState('')
  const [exporting, setExporting] = useState(false)
  const [exportOptions, setExportOptions] = useState(false)
  const [exportFormat, setExportFormat] = useState('a4')
  const [printSizes, setPrintSizes] = useState({ a4: 10, booklet: 9 })
  const [coverFonts, setCoverFonts] = useState(defaultCoverFonts)
  const songsRef = useRef(null)

  useEffect(() => {
    if (!stage) return undefined
    return keepScreenAwake(navigator, document)
  }, [stage])

  useEffect(() => {
    if (!stage || !scrollSpeed) return undefined
    if (!songsRef.current) return undefined
    return startAutoScroll(window, scrollSpeed, songsRef.current)
  }, [stage, scrollSpeed, booklet])

  useEffect(() => {
    let active = true
    setBooklet(null)
    setError('')
    supabase.from('libretti').select('id,titolo_riga_1,titolo_riga_2,intestazione,nome_gruppo,modalita,libretto_canti(id,posizione,versione,momento,canti_solo_testo(id,titolo,contenuto,canti_con_accordi(contenuto)))')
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
  const printOptions = { fontSize: printSizes[exportFormat], coverFonts }
  async function exportPdf(action) {
    setExportError('')
    if (action === 'print' && exportFormat === 'a4') {
      setExporting(true)
      try {
        const families = { sans: 'PrintSans', serif: 'PrintSerif', italic: 'PrintSans', mono: 'PrintMono' }
        const selected = Object.values(coverFonts).flatMap((font) => [400, 700].map((weight) => `${font === 'italic' ? 'italic ' : ''}${weight} 24pt ${families[font]}`))
        const faces = ['400 10pt PrintSans', '700 10pt PrintSans', 'italic 400 10pt PrintSans', 'italic 700 10pt PrintSans', ...selected]
        await Promise.all(faces.map((face) => document.fonts.load(face)))
        window.print()
      } catch (failure) {
        setExportError(`Impossibile preparare la stampa: ${failure.message}`)
      } finally {
        setExporting(false)
      }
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
      if (target) await openPdf(printModel, exportFormat, target, printOptions)
      else await downloadPdf(printModel, exportFormat, printOptions)
    } catch (failure) {
      if (target && !target.closed) target.close()
      setExportError(`Impossibile generare il PDF: ${failure.message}`)
    } finally {
      setExporting(false)
    }
  }
  return (
    <section className={`workspace-section ${stage ? 'stage-mode' : ''} ${stage && stageDark ? 'stage-mode-dark' : ''}`}>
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
          <div className="flex items-center gap-2" aria-label="Trasposizione">
            <button type="button" className={button} aria-label="Abbassa di un semitono" onClick={() => setTranspose((value) => value - 1)}>−1</button>
            <button type="button" className={button} aria-label="Ripristina tonalità originale" onClick={() => setTranspose(0)}>0</button>
            <button type="button" className={button} aria-label="Alza di un semitono" onClick={() => setTranspose((value) => value + 1)}>+1</button>
            <span aria-live="polite">{transpose > 0 ? '+' : ''}{transpose}</span>
          </div>
          <label className="flex items-center gap-2"><input type="checkbox" checked={stage} onChange={(event) => {
            setStage(event.target.checked)
            if (!event.target.checked) {
              setScrollSpeed(0)
              setStageDark(false)
            }
          }} />Modalità Leggio</label>
          {stage && <button type="button" className={button} aria-label="Tema scuro" aria-pressed={stageDark} onClick={() => setStageDark((dark) => !dark)}>
            Tema: {stageDark ? 'Scuro' : 'Chiaro'}
          </button>}
          {stage && <label className="grid gap-1 text-sm">Velocità scorrimento: {scrollSpeed}
            <input type="range" min="0" max="120" step="5" value={scrollSpeed} onChange={(event) => setScrollSpeed(Number(event.target.value))} />
          </label>}
        </div>
        <ExportControls open={exportOptions} onToggle={() => setExportOptions(!exportOptions)} format={exportFormat} onFormat={setExportFormat} onExport={exportPdf} exporting={exporting}
          fontSize={printSizes[exportFormat]} onFontSize={(size) => setPrintSizes((previous) => ({ ...previous, [exportFormat]: size }))}
          coverFonts={coverFonts} onCoverFont={(key, font) => setCoverFonts((previous) => ({ ...previous, [key]: font }))} />
        <QrButton id={id} />
      </div>
      {exportError && <p className="mt-3 text-red-700" role="alert">{exportError}</p>}
      {matches.length === 0 && <p className="mt-4">Nessun canto corrisponde alla ricerca.</p>}
      <div className="reader-layout">
      <nav className="surface-card reader-index" tabIndex={0} aria-label="Indice del libretto">
        <h3 className="font-semibold">Indice <span className="text-sm font-normal text-slate-600">({matches.length})</span></h3>
        <ul className="mt-3 grid gap-2">
          {matches.map((entry) => <li key={entry.id}><button className="text-left underline" type="button" onClick={() => {
            const container = songsRef.current
            const song = document.getElementById(`song-${entry.id}`)
            if (container && song) container.scrollTo({ top: container.scrollTop + song.getBoundingClientRect().top - container.getBoundingClientRect().top - 16 })
          }}>{entry.posizione}. {entry.canti_solo_testo.titolo}</button></li>)}
        </ul>
      </nav>
      <div ref={songsRef} className="surface-card reader-songs" style={{ fontSize }} tabIndex={0} role="region" aria-label="Canti del libretto">
        {matches.map((entry) => {
          const song = entry.canti_solo_testo
          const renderedSong = printModel.songs.find((item) => item.id === entry.id)
          return (
            <article id={`song-${entry.id}`} key={entry.id} className="mb-8">
              {renderedSong.moment && <p className="mb-1 text-sm font-semibold">{renderedSong.moment}</p>}
              <h3 className="mb-3 font-bold">{entry.posizione}. {song.titolo.toLocaleUpperCase('it-IT')}</h3>
              <SongContent content={renderedSong.content} showChords={renderedSong.chords} transpose={transpose} />
            </article>
          )
        })}
      </div>
      </div>
      <PrintBooklet model={printModel} options={printOptions} />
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
