import { coverFontOptions } from './printOptions'

const button = 'rounded border border-slate-400 px-3 py-1'

export default function ExportControls({ open, onToggle, format, onFormat, onExport, exporting, fontSize, onFontSize, coverFonts, onCoverFont }) {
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
        <label className="grid gap-1">Dimensione carattere di stampa: {fontSize} pt (8–13 pt)
          <input type="range" min="8" max="13" step="1" value={fontSize} onChange={(event) => onFontSize(Number(event.target.value))} />
        </label>
        <fieldset className="grid gap-2">
          <legend className="font-semibold">Font copertina</legend>
          {[['heading', 'Intestazione superiore'], ['title', 'Titolo principale'], ['group', 'Piè di copertina']].map(([key, label]) => (
            <label key={key} className="grid gap-1">{label}
              <select className="input-control" value={coverFonts[key]} onChange={(event) => onCoverFont(key, event.target.value)}>
                {coverFontOptions.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
              </select>
            </label>
          ))}
        </fieldset>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="primary-button" onClick={() => onExport('download')} disabled={exporting}>{exporting ? 'Generazione PDF...' : 'Scarica PDF'}</button>
          <button type="button" className={button} onClick={() => onExport('print')} disabled={exporting}>Stampa libretto</button>
        </div>
      </div>}
    </>
  )
}
