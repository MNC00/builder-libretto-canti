import { useState } from 'react'
import RichSongEditor from './RichSongEditor'
import SongContent from './SongContent'
import { textOnlyContent, toRichDocument } from './songEditorModel'

const fieldStyle = 'rounded border border-slate-400 px-3 py-2'
export const section = () => ({ tipo: 'strofa', righe: [[{ tipo: 'testo', valore: '' }]] })

export function editorContentError(content) {
  try {
    toRichDocument(content)
    return ''
  } catch (error) {
    return error.message
  }
}

export default function SongFields({ song, setSong }) {
  const [preview, setPreview] = useState(false)
  const error = editorContentError(song.contenuto)
  return (
    <>
      <label className="grid gap-1">
        Titolo
        <input className={fieldStyle} value={song.titolo} onChange={(event) => setSong((previous) => ({ ...previous, titolo: event.target.value }))} required />
      </label>
      {error
        ? <p role="alert" className="text-red-700">{error} Il salvataggio è disabilitato.</p>
        : <>
          <RichSongEditor song={song} setSong={setSong} />
          <button type="button" className="justify-self-start rounded border border-slate-400 px-3 py-1" aria-expanded={preview} onClick={() => setPreview(!preview)}>
            {preview ? 'Nascondi anteprima solo testo' : 'Anteprima solo testo'}
          </button>
          {preview && <div className="rounded border border-slate-300 p-3"><SongContent content={textOnlyContent(song.contenuto)} showChords={false} /></div>}
        </>}
    </>
  )
}
