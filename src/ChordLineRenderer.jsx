import { chordSegments, parseChordLine } from './chordLine'

export default function ChordLineRenderer({ line, showChords }) {
  const { characters, chords } = parseChordLine(line)
  if (!showChords || !chords.length) return <div>{characters.join('') || '\u00a0'}</div>

  return (
    <div className="chord-line">
      {chordSegments(characters, chords).map((segment, index) => (
        <span className="chord-cell" key={index}>
          <strong className="chord-mark">{segment.chord || '\u00a0'}</strong>
          <span className="chord-lyrics">{segment.text || '\u00a0'}</span>
        </span>
      ))}
    </div>
  )
}
