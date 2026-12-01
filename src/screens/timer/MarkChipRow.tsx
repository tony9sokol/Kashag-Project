import { findMarkLabel, toggleSelection } from './waveSelection'

interface MarkChipRowProps {
  waitingMarks: string[]
  selectedMarks: string[]
  onSelectionChange: (selectedMarks: string[]) => void
}

export function MarkChipRow({ waitingMarks, selectedMarks, onSelectionChange }: MarkChipRowProps) {
  if (waitingMarks.length === 0) return null
  return (
    <div className="chip-list company-row" aria-label="סימונים">
      {waitingMarks.map((mark) => (
        <button
          key={mark}
          type="button"
          aria-pressed={selectedMarks.includes(mark)}
          className={selectedMarks.includes(mark) ? 'chip selected' : 'chip'}
          onClick={() => onSelectionChange(toggleSelection(selectedMarks, mark))}
        >
          {findMarkLabel(mark)}
        </button>
      ))}
    </div>
  )
}
