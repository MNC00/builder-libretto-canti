const buttonStyle = 'rounded border border-slate-400 px-3 py-1 disabled:opacity-50'
const fieldStyle = 'rounded border border-slate-400 px-3 py-2'
const fragment = (tipo = 'testo') => ({ tipo, valore: '' })
const line = () => [fragment()]
export const section = () => ({ tipo: 'strofa', righe: [line()] })

export default function SongFields({ song, setSong }) {
  function updateSection(index, update) {
    setSong((previous) => ({
      ...previous,
      contenuto: previous.contenuto.map((item, position) => position === index ? update(item) : item),
    }))
  }

  function updateLine(sectionIndex, lineIndex, update) {
    updateSection(sectionIndex, (item) => ({
      ...item,
      righe: item.righe.map((row, position) => position === lineIndex ? update(row) : row),
    }))
  }

  return (
    <>
      <label className="grid gap-1">
        Titolo
        <input className={fieldStyle} value={song.titolo} onChange={(event) => setSong((previous) => ({ ...previous, titolo: event.target.value }))} required />
      </label>
      {song.contenuto.map((item, sectionIndex) => (
        <fieldset className="grid gap-3 rounded border border-slate-300 p-4" key={sectionIndex}>
          <legend className="px-1">Sezione {sectionIndex + 1}</legend>
          <label className="grid gap-1">
            Tipo di sezione
            <select className={fieldStyle} value={item.tipo} onChange={(event) => updateSection(sectionIndex, (current) => ({ ...current, tipo: event.target.value }))}>
              <option value="strofa">Strofa</option>
              <option value="ritornello">Ritornello (grassetto)</option>
              <option value="speciale">Parte speciale (corsivo)</option>
            </select>
          </label>
          {item.righe.map((row, lineIndex) => (
            <div className="grid gap-2 rounded bg-slate-50 p-3" key={lineIndex}>
              <p className="font-medium">Riga {lineIndex + 1}</p>
              {row.map((part, partIndex) => (
                <div className="flex flex-wrap items-end gap-2" key={partIndex}>
                  <label className="grid min-w-48 flex-1 gap-1">
                    {part.tipo === 'accordo' ? 'Accordo' : 'Testo'}
                    <input className={fieldStyle} value={part.valore} onChange={(event) => updateLine(sectionIndex, lineIndex, (current) => current.map((entry, position) => position === partIndex ? { ...entry, valore: event.target.value } : entry))} />
                  </label>
                  <button type="button" className={buttonStyle} onClick={() => updateLine(sectionIndex, lineIndex, (current) => current.map((entry, position) => position === partIndex ? { ...entry, tipo: entry.tipo === 'testo' ? 'accordo' : 'testo' } : entry))}>
                    {part.tipo === 'testo' ? 'È un accordo' : 'È testo'}
                  </button>
                  <button type="button" className={buttonStyle} aria-label={`Rimuovi ${part.tipo} ${partIndex + 1}, riga ${lineIndex + 1}, sezione ${sectionIndex + 1}`} onClick={() => updateLine(sectionIndex, lineIndex, (current) => current.filter((_, position) => position !== partIndex))}>Rimuovi</button>
                </div>
              ))}
              <div className="flex flex-wrap gap-2">
                <button type="button" className={buttonStyle} onClick={() => updateLine(sectionIndex, lineIndex, (current) => [...current, fragment()])}>Aggiungi testo</button>
                <button type="button" className={buttonStyle} onClick={() => updateLine(sectionIndex, lineIndex, (current) => [...current, fragment('accordo')])}>Aggiungi accordo</button>
                <button type="button" className={buttonStyle} onClick={() => updateSection(sectionIndex, (current) => ({ ...current, righe: current.righe.filter((_, position) => position !== lineIndex) }))}>Rimuovi riga {lineIndex + 1}</button>
              </div>
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={buttonStyle} onClick={() => updateSection(sectionIndex, (current) => ({ ...current, righe: [...current.righe, line()] }))}>Aggiungi riga</button>
            <button type="button" className={buttonStyle} onClick={() => setSong((previous) => ({ ...previous, contenuto: previous.contenuto.filter((_, position) => position !== sectionIndex) }))}>Rimuovi sezione {sectionIndex + 1}</button>
          </div>
        </fieldset>
      ))}
      <button type="button" className={`${buttonStyle} justify-self-start`} onClick={() => setSong((previous) => ({ ...previous, contenuto: [...previous.contenuto, section()] }))}>Aggiungi sezione</button>
    </>
  )
}
