const button = 'rounded border border-slate-400 px-3 py-1'

export default function ExportControls({ open, onToggle, format, onFormat, onExport, exporting }) {
  return (
    <>
      <button type="button" className="primary-button" aria-expanded={open} aria-controls="export-options" onClick={onToggle}>Stampa / Scarica PDF</button>
      {open && <div id="export-options" className="grid gap-3">
        <fieldset className="grid gap-2">
          <legend className="font-semibold">Formato</legend>
          <label className="flex items-center gap-2"><input type="radio" name="export-format" value="a4" checked={format === 'a4'} onChange={() => onFormat('a4')} />Standard (A4 verticale)</label>
          <label className="flex items-center gap-2"><input type="radio" name="export-format" value="booklet" checked={format === 'booklet'} onChange={() => onFormat('booklet')} />Opuscolo / Booklet (A4 orizzontale → A5)</label>
        </fieldset>
        {format === 'booklet' && <p>Stampa A4 Orizzontale, fronte-retro lato corto, piega e spilla al centro.</p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" className="primary-button" onClick={() => onExport('download')} disabled={exporting}>{exporting ? 'Generazione PDF...' : 'Scarica PDF'}</button>
          <button type="button" className={button} onClick={() => onExport('print')} disabled={exporting}>Stampa libretto</button>
        </div>
      </div>}
    </>
  )
}
