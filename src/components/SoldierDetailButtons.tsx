import type { MouseEvent, PointerEvent } from 'react'
import { setGender, setPraying } from '../db/soldierDetailsRepository'
import type { Soldier } from '../db/schema'

// One-tap fixes next to a soldier's name, for a list that came without gender or praying.
// The keyboard stays open on the field being typed in.
export function SoldierDetailButtons({ soldier, isReadOnly }: { soldier: Soldier; isReadOnly: boolean }) {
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
    </div>
  )
}

function keepInputFocused(event: PointerEvent<HTMLButtonElement> | MouseEvent<HTMLButtonElement>): void {
  event.preventDefault()
}
