import type { KeyboardEvent, PointerEvent } from 'react'
import { vibrate } from '../../lib/deviceFeedback'

const FINISH_VIBRATION_MILLISECONDS = 25
const ACTIVATION_KEYS = ['Enter', ' ']

interface FinishButtonProps {
  isEnabled: boolean
  nextBib: number
  // Said on the button while it cannot be pressed.
  disabledReason: string
  onFinish: () => void
}

export function FinishButton({ isEnabled, nextBib, disabledReason, onFinish }: FinishButtonProps) {
  function recordFinish() {
    onFinish()
    vibrate(FINISH_VIBRATION_MILLISECONDS)
  }

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>) {
    event.preventDefault()
    recordFinish()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (!ACTIVATION_KEYS.includes(event.key) || event.repeat) return
    event.preventDefault()
    recordFinish()
  }

  return (
    <button
      type="button"
      className="dock-button"
      disabled={!isEnabled}
      onPointerDown={handlePointerDown}
      onKeyDown={handleKeyDown}
    >
      <b>סיום</b>
      <small>{isEnabled ? `מספר ${nextBib}` : disabledReason}</small>
    </button>
  )
}
