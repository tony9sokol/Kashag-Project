import { toggleSelection } from './waveSelection'

interface ChipChoice {
  value: string
  label: string
}

interface ChoiceChipRowProps {
  label: string
  choices: ChipChoice[]
  selectedValues: string[]
  onSelectionChange: (selectedValues: string[]) => void
}

export function ChoiceChipRow({ label, choices, selectedValues, onSelectionChange }: ChoiceChipRowProps) {
  if (choices.length === 0) return null
  return (
    <div className="chip-list company-row" aria-label={label}>
      {choices.map((choice) => (
        <button
          key={choice.value}
          type="button"
          aria-pressed={selectedValues.includes(choice.value)}
          className={selectedValues.includes(choice.value) ? 'chip selected' : 'chip'}
          onClick={() => onSelectionChange(toggleSelection(selectedValues, choice.value))}
        >
          {choice.label}
        </button>
      ))}
    </div>
  )
}
