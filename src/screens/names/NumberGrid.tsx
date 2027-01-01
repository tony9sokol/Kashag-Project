import { keepInputFocused } from '../../components/keepInputFocused'

interface NumberGridProps {
  bibs: number[]
  currentBib: number | null
  onChoose: (bib: number) => void
}

// Finish numbers to jump to. Soldiers come to be named in any order, so every number is one
// tap away, and the tap leaves the keyboard open.
export function NumberGrid({ bibs, currentBib, onChoose }: NumberGridProps) {
  return (
    <ul className="number-grid" aria-label="מעבר למספר">
      {bibs.map((bib) => (
        <li key={bib}>
          <button
            type="button"
            className={`number-button ${bib === currentBib ? 'selected' : ''}`.trim()}
            aria-label={`מעבר למספר ${bib}`}
            aria-pressed={bib === currentBib}
            onPointerDown={keepInputFocused}
            onMouseDown={keepInputFocused}
            onClick={() => onChoose(bib)}
          >
            {bib}
          </button>
        </li>
      ))}
    </ul>
  )
}
