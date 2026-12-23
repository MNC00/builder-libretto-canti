import { useState } from 'react'
import RichSongEditor from './RichSongEditor'
import ChordAlignmentEditor from './ChordAlignmentEditor'
import SongContent from './SongContent'
import { textOnlyContent, toRichDocument } from './songEditorModel'
import { fromChordProSections, toChordProSections } from './chordPro'

const fieldStyle = 'rounded border border-slate-400 px-3 py-2'
export const section = () => ({ tipo: 'strofa', righe: [[{ tipo: 'testo', valore: '' }]] })

export function editorContentError(content, rawError = '') {
  if (rawError) return rawError
  try {
    toRichDocument(content)
    return ''
  } catch (error) {
    return error.message
  }
}

export default function SongFields({ song, setSong }) {
  const [preview, setPreview] = useState(false)
  const [chordPreview, setChordPreview] = useState(false)
  const [mode, setMode] = useState(song.rawDraft ? 'raw' : 'text')
  const [modeError, setModeError] = useState('')
  const error = editorContentError(song.contenuto)

  function changeMode(next) {
    if (song.rawError) return
    setModeError('')
    if (next === 'raw') {
      try {
        const draft = toChordProSections(song.contenuto)
        setSong((previous) => ({ ...previous, rawDraft: draft, rawError: '' }))
      } catch (failure) {
        setModeError(failure.message)
        return
      }
    } else {
      setSong((previous) => {
        const { rawDraft, rawError, ...rest } = previous
        return rest
      })
    }
    setMode(next)
  }

  function updateRaw(index, text) {
    setSong((previous) => {
      const rawDraft = previous.rawDraft.map((section, current) => current === index ? { ...section, text } : section)
      try {
        return { ...previous, rawDraft, rawError: '', contenuto: fromChordProSections(rawDraft) }
      } catch (failure) {
        return { ...previous, rawDraft, rawError: failure.message }
      }
    })
  }

  return (
    <>
      <label className="grid gap-1">
        Titolo
        <input className={fieldStyle} value={song.titolo} onChange={(event) => setSong((previous) => ({ ...previous, titolo: event.target.value }))} required />
      </label>
      {error
        ? <p role="alert" className="text-red-700">{error} Il salvataggio è disabilitato.</p>
        : <>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Modalità editor">
            <button type="button" className={fieldStyle} aria-pressed={mode === 'text'} disabled={Boolean(song.rawError)} onClick={() => changeMode('text')}>Modifica testo</button>
            <button type="button" className={fieldStyle} aria-pressed={mode === 'alignment'} disabled={Boolean(song.rawError)} onClick={() => changeMode('alignment')}>Allinea accordi</button>
            <button type="button" className={fieldStyle} aria-pressed={mode === 'raw'} disabled={Boolean(song.rawError) && mode !== 'raw'} onClick={() => changeMode('raw')}>ChordPro raw</button>
          </div>
          {mode === 'text' && <RichSongEditor song={song} setSong={setSong} />}
          {mode === 'alignment' && <ChordAlignmentEditor song={song} setSong={setSong} />}
          {mode === 'raw' && song.rawDraft?.map((item, index) => (
            <label key={index} className="grid gap-1">
              <span className="capitalize">{item.tipo} {index + 1}</span>
              <textarea className={`${fieldStyle} song-raw-text min-h-32 font-mono`} value={item.text} onChange={(event) => updateRaw(index, event.target.value)} />
            </label>
          ))}
          {song.rawError && <p role="alert" className="text-red-700">{song.rawError} Correggi la bozza prima di cambiare vista o salvare.</p>}
          {modeError && <p role="alert" className="text-red-700">{modeError}</p>}
          <button type="button" className="justify-self-start rounded border border-slate-400 px-3 py-1" aria-expanded={chordPreview} onClick={() => setChordPreview(!chordPreview)}>
            {chordPreview ? 'Nascondi anteprima con accordi' : 'Anteprima con accordi'}
          </button>
          {chordPreview && <div className="song-preview-scroll rounded border border-slate-300 p-3" tabIndex={0} role="region" aria-label="Anteprima con accordi"><SongContent content={song.contenuto} showChords /></div>}
          <button type="button" className="justify-self-start rounded border border-slate-400 px-3 py-1" aria-expanded={preview} onClick={() => setPreview(!preview)}>
            {preview ? 'Nascondi anteprima solo testo' : 'Anteprima solo testo'}
          </button>
          {preview && <div className="song-preview-scroll rounded border border-slate-300 p-3" tabIndex={0} role="region" aria-label="Anteprima solo testo"><SongContent content={textOnlyContent(song.contenuto)} showChords={false} /></div>}
        </>}
    </>
  )
}
