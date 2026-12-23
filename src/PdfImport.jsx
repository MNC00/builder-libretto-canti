import { useRef, useState } from 'react'
import { detectSongs } from './pdfSongs'
import PdfReview from './PdfReview'
import { useWorkStatus } from './WorkGuard'

export default function PdfImport({ onSaved }) {
  const [results, setResults] = useState([])
  const [busy, setBusy] = useState(false)
  const [importing, setImporting] = useState(false)
  const [revision, setRevision] = useState(0)
  const [reviewIncomplete, setReviewIncomplete] = useState(false)
  const [mode, setMode] = useState('booklet')
  const fileInput = useRef(null)
  const extractionProblem = results.some((result) =>
    result.error || !result.songs?.length || result.pages?.some((page) => page.error || page.lines.every((value) => !value.trim())),
  )
  const needsConfirmation = results.length > 0 && (extractionProblem || reviewIncomplete)
  useWorkStatus('import', needsConfirmation, busy || importing)

  function canReplace() {
    return !needsConfirmation || window.confirm('La revisione contiene canti non salvati o problemi da recuperare. Abbandonarla?')
  }

  async function importFiles(files) {
    if (busy || importing || files.length === 0) return
    if (!canReplace()) return
    setBusy(true)
    try {
      const next = []
      for (const file of files) {
        try {
          if (!file.name.toLowerCase().endsWith('.pdf')) throw new Error('Seleziona un file PDF.')
          const { extractPdf } = await import('./pdfExtractor')
          const pages = await extractPdf(file)
          next.push({ name: file.name, pages, songs: detectSongs(pages, file.name, { mode }) })
        } catch (error) {
          next.push({ name: file.name, error: error.message })
        }
      }
      setReviewIncomplete(next.some((result) => result.songs?.length > 0))
      setResults(next)
      setRevision((value) => value + 1)
    } finally {
      setBusy(false)
    }
  }

  function drop(event) {
    event.preventDefault()
    importFiles(Array.from(event.dataTransfer.files))
  }

  function finishReview() {
    if (busy || importing || !canReplace()) return
    setResults([])
    setReviewIncomplete(false)
    fileInput.current?.focus()
  }

  return (
    <section className="mt-8 border-t border-slate-200 pt-6" aria-labelledby="pdf-title">
      <h3 id="pdf-title" className="text-xl font-semibold">Importa da PDF</h3>
      <p className="mt-2 text-slate-600">L'estrazione avviene nel browser. I PDF scansionati senza testo non sono supportati.</p>
      <label className="mt-4 grid max-w-md gap-1">
        Tipo dei PDF da importare
        <select className="rounded border border-slate-400 bg-white px-3 py-2" value={mode} disabled={busy || importing} onChange={(event) => setMode(event.target.value)}>
          <option value="booklet">Libretto: suddivisione automatica</option>
          <option value="single">Un canto per PDF</option>
        </select>
      </label>
      <div className="mt-4 rounded border-2 border-dashed border-slate-400 p-4" onDragOver={(event) => event.preventDefault()} onDrop={drop}>
        <label className="grid gap-2">
          Trascina qui uno o più PDF oppure selezionali
          <input ref={fileInput} type="file" accept=".pdf,application/pdf" multiple disabled={busy || importing} onChange={(event) => { importFiles(Array.from(event.target.files)); event.target.value = '' }} />
        </label>
      </div>
      {busy && <p className="mt-3" role="status">Estrazione in corso...</p>}
      <ul className="mt-3 grid gap-3">
        {results.map((result, index) => (
          <li className="rounded border border-slate-200 p-3" key={`${result.name}-${index}`}>
            <h4 className="font-semibold">{result.name}</h4>
            {result.error && <p className="text-red-700" role="alert">Estrazione non riuscita: {result.error}</p>}
            {result.songs && <p className="mt-2">{result.songs.length} canti proposti · {result.pages.length} pagine</p>}
            {result.pages?.filter((page) => page.error || page.lines.every((value) => !value.trim())).map((page) => (
              <div className="mt-2" key={page.number}>
                {page.error && <p className="text-red-700" role="alert">Pagina {page.number}: {page.error}</p>}
                {!page.error && page.lines.every((value) => !value.trim()) && <p role="alert">Pagina {page.number}: nessun testo estraibile.</p>}
              </div>
            ))}
            {result.pages?.some((page) => !page.error && page.lines.some((value) => value.trim())) && (
              <details className="mt-2">
                <summary className="cursor-pointer">Mostra testo estratto per pagina</summary>
                {result.pages.filter((page) => !page.error && page.lines.some((value) => value.trim())).map((page) => (
                  <details className="mt-2" key={page.number}>
                    <summary className="cursor-pointer">Pagina {page.number}</summary>
                    <pre className="pdf-page-text mt-2 overflow-auto whitespace-pre-wrap" tabIndex={0} aria-label="Testo estratto dalla pagina">{page.lines.join('\n')}</pre>
                  </details>
                ))}
              </details>
            )}
          </li>
        ))}
      </ul>
      {results.some((result) => result.songs?.length > 0) && (
        <PdfReview key={revision} songs={results.flatMap((result) => result.songs ?? [])} onSaved={onSaved} onBusyChange={setImporting} onReviewIncomplete={setReviewIncomplete} />
      )}
      {results.length > 0 && (
        <button type="button" className="mt-5 rounded border border-slate-400 px-4 py-2 disabled:opacity-50"
          disabled={busy || importing} onClick={finishReview}>Termina e importa altri PDF</button>
      )}
    </section>
  )
}
