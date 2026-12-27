import { useId } from 'react'
import { Icon } from '../../components/Icon'
import { toggleSelection } from './waveSelection'

interface TileChoice {
  value: string
  label: string
  soldierCount: number
}

interface GroupTilesProps {
  label: string
  choices: TileChoice[]
  selectedValues: string[]
  onSelectionChange: (selectedValues: string[]) => void
}

export function GroupTiles({ label, choices, selectedValues, onSelectionChange }: GroupTilesProps) {
  const idPrefix = useId()
  if (choices.length === 0) return null
  return (
    <div className="tile-group" role="group" aria-label={label}>
      <div className="group-heading">{label}</div>
      <div className="tile-grid">
        {choices.map((choice) => {
          const isSelected = selectedValues.includes(choice.value)
          const countId = `${idPrefix}-${choice.value}`
          return (
            <button
              key={choice.value}
              type="button"
              aria-label={choice.label}
              aria-describedby={countId}
              aria-pressed={isSelected}
              className={isSelected ? 'tile selected' : 'tile'}
              onClick={() => onSelectionChange(toggleSelection(selectedValues, choice.value))}
            >
              {isSelected && (
                <span className="tile-check">
                  <Icon name="check" size={16} strokeWidth={2.6} />
                </span>
              )}
              <b>{choice.label}</b>
              <small id={countId}>{choice.soldierCount === 0 ? 'אין ברשימה' : `${choice.soldierCount} ברשימה`}</small>
            </button>
          )
        })}
      </div>
    </div>
  )
}
