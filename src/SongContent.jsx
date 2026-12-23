export default function SongContent({ content, showChords }) {
  return content.map((section, index) => (
    <div key={index} className={`song-section mb-4 whitespace-pre-wrap ${section.tipo === 'ritornello' ? 'font-bold' : ''} ${section.tipo === 'speciale' ? 'italic' : ''}`}>
      {section.righe.map((line, lineIndex) => (
        <div key={lineIndex}>
          {line.map((part, partIndex) => part.tipo === 'accordo'
            ? showChords && <span className="font-semibold text-blue-800" key={partIndex}>[{part.valore}]</span>
            : <span key={partIndex}>{part.valore}</span>)}
          {line.length === 0 && '\u00a0'}
        </div>
      ))}
    </div>
  ))
}
