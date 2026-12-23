import { useState } from 'react'
import { moveChord, readAlignment, writeAlignment } from './chordAlignment'

const button = 'rounded border border-slate-400 px-2 py-1 disabled:opacity-50'

export default function ChordAlignmentEditor({ song, setSong }) {
  const [selected, setSelected] = useState(null)
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  function choose(section, row, position, index, value = '') {
    setSelected({ section, row, position, index })
    setName(value)
    setError('')
  }

  function update(action) {
    if (!selected) return
    const alignment = readAlignment(song.contenuto[selected.section].righe[selected.row])
    let chords = alignment.chords.map((item) => ({ ...item }))
    if (action === 'left' || action === 'right') {
      chords = moveChord(alignment, selected.index, action === 'left' ? -1 : 1)
    } else if (action === 'delete') {
      chords.splice(selected.index, 1)
    } else {
      if (!name.trim() || /[\[\]\\\r\n]/u.test(name)) {
        setError('Inserisci un accordo senza parentesi quadre o barre inverse.')
        return
      }
      if (selected.index === null) chords.push({ position: selected.position, value: name.trim() })
      else chords[selected.index].value = name.trim()
    }
    const line = writeAlignment(alignment.characters, chords)
    setSong((previous) => ({
      ...previous,
      contenuto: previous.contenuto.map((section, sectionIndex) => sectionIndex !== selected.section ? section : ({
        ...section,
        righe: section.righe.map((row, rowIndex) => rowIndex === selected.row ? line : row),
      })),
    }))
    if (action === 'left' || action === 'right') {
      const sorted = chords.map((chord, index) => ({ ...chord, index }))
        .sort((a, b) => a.position - b.position || a.index - b.index)
      const index = sorted.findIndex((chord) => chord.index === selected.index)
      setSelected({ ...selected, index, position: chords[selected.index].position })
    } else {
      setSelected(null)
    }
    setError('')
  }

  return (
    <div className="grid gap-3">
      <p className="text-sm text-slate-600">Seleziona un accordo per modificarlo o un carattere per aggiungerne uno prima di esso.</p>
      <div className="song-alignment-list grid gap-3" tabIndex={0} role="region" aria-label="Allineamento accordi">
      {song.contenuto.map((section, sectionIndex) => (
        <div key={sectionIndex} className="grid gap-2 rounded border border-slate-300 p-2">
          <strong className="text-sm capitalize">{section.tipo}</strong>
          {section.righe.map((line, rowIndex) => {
            const alignment = readAlignment(line)
            if (alignment.legacy) return (
              <p key={rowIndex} className="text-sm text-amber-800">
                Riga di soli accordi conservata: usa la vista testo o raw per associarla al verso. {alignment.chords.map((chord) => chord.value).join(' ')}
              </p>
            )
            return (
              <div key={rowIndex} className="flex flex-wrap items-end" aria-label={`Riga ${rowIndex + 1}`}>
                {[...alignment.characters, ''].map((character, position) => (
                  <span key={position} className="inline-flex min-w-4 flex-col items-center justify-end">
                    {alignment.chords.map((chord, index) => chord.position === position && (
                      <button key={index} type="button" className="rounded border border-blue-600 bg-blue-50 px-1 text-xs font-bold text-blue-900"
                        aria-label={`Modifica accordo ${chord.value}, riga ${rowIndex + 1}, posizione ${position + 1}`}
                        onClick={() => choose(sectionIndex, rowIndex, position, index, chord.value)}>{chord.value}</button>
                    ))}
                    <button type="button" className="min-w-4 whitespace-pre border-b border-dotted border-slate-300 text-center hover:bg-blue-100 focus:bg-blue-100"
                      aria-label={`Inserisci accordo ${position === alignment.characters.length ? 'alla fine' : `prima del carattere ${position + 1}`}, riga ${rowIndex + 1}`}
                      onClick={() => choose(sectionIndex, rowIndex, position, null)}>
                      {character === ' ' ? '\u00a0' : character || '+'}
                    </button>
                  </span>
                ))}
              </div>
            )
          })}
        </div>
      ))}
      </div>
      {selected && (
        <div className="sticky bottom-0 z-10 flex flex-wrap items-end gap-2 rounded border border-blue-300 bg-blue-50 p-3 shadow">
          <label className="grid gap-1 text-sm font-semibold">Nome accordo
            <input className="rounded border border-slate-400 bg-white px-2 py-1" value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          <button type="button" className={button} onClick={() => update('save')}>{selected.index === null ? 'Aggiungi' : 'Modifica'}</button>
          {selected.index !== null && <>
            <button type="button" className={button} onClick={() => update('left')} aria-label="Sposta accordo a sinistra">←</button>
            <button type="button" className={button} onClick={() => update('right')} aria-label="Sposta accordo a destra">→</button>
            <button type="button" className={button} onClick={() => update('delete')}>Elimina accordo</button>
          </>}
          <button type="button" className={button} onClick={() => setSelected(null)}>Annulla</button>
          {error && <p role="alert" className="w-full text-red-700">{error}</p>}
        </div>
      )}
    </div>
  )
}
