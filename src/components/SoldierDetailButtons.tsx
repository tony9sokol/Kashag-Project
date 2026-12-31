import type { MouseEvent, PointerEvent } from 'react'
import { setGender, setPraying, setStartWave } from '../db/soldierDetailsRepository'
import type { Soldier, StartWave, Team } from '../db/schema'
import { StartWaveSelect } from './StartWaveSelect'

// One-tap fixes next to a soldier's name, for a list that came without gender or praying.
// The keyboard stays open on the field being typed in.
interface SoldierDetailButtonsProps {
  soldier: Soldier
  isReadOnly: boolean
  // Given on the names screen, where a wrong start shows as a wrong time.
  waves?: StartWave[]
  teams?: Team[]
}

export function SoldierDetailButtons({ soldier, isReadOnly, waves, teams = [] }: SoldierDetailButtonsProps) {
  const isFemale = soldier.gender === 'F'
  return (
    <div className="soldier-details">
      <button
        type="button"
        disabled={isReadOnly}
        aria-label={`${soldier.name}: ${isFemale ? 'בת, להחליף לבן' : 'בן, להחליף לבת'}`}
        onPointerDown={keepInputFocused}
        onMouseDown={keepInputFocused}
        onClick={() => void setGender(soldier.id, isFemale ? 'M' : 'F')}
      >
        {isFemale ? 'בת' : 'בן'} ⇄
      </button>
      <button
        type="button"
        disabled={isReadOnly}
        className={soldier.isPraying ? 'is-on' : undefined}
        aria-label={`${soldier.name}: מתפלל/ת`}
        aria-pressed={soldier.isPraying}
        onPointerDown={keepInputFocused}
        onMouseDown={keepInputFocused}
        onClick={() => void setPraying(soldier.id, !soldier.isPraying)}
      >
        {soldier.isPraying ? '✓ ' : ''}מתפלל/ת
      </button>
      {waves && (
        <StartWaveSelect
          soldier={soldier}
          waves={waves}
          teams={teams}
          value={soldier.startWaveId ?? null}
          disabled={isReadOnly}
          className="start-wave-select"
          onChange={(startWaveId) => void setStartWave(soldier.id, startWaveId)}
        />
      )}
    </div>
  )
}

function keepInputFocused(event: PointerEvent<HTMLButtonElement> | MouseEvent<HTMLButtonElement>): void {
  event.preventDefault()
}
