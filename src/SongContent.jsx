import ChordLineRenderer from './ChordLineRenderer'

export default function SongContent({ content, showChords, transpose = 0 }) {
  return content.map((section, index) => (
    <div key={index} className={`song-section mb-4 whitespace-pre-wrap ${section.tipo === 'ritornello' ? 'font-bold' : ''} ${section.tipo === 'speciale' ? 'italic' : ''}`}>
      {section.righe.map((line, lineIndex) => (
        <ChordLineRenderer key={lineIndex} line={line} showChords={showChords} transpose={transpose} />
      ))}
    </div>
  ))
}
