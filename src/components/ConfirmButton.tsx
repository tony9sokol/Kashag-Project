import type { ReactNode } from 'react'
import { useTemporaryArming } from '../lib/useTemporaryArming'

interface ConfirmButtonProps {
  label: ReactNode
  confirmationLabel: string
  onConfirm: () => void
  isDanger?: boolean
  isDisabled?: boolean
  className?: string
  // Names the button for screen readers when the visible label alone is ambiguous in a list.
  ariaLabel?: string
}

export function ConfirmButton(props: ConfirmButtonProps) {
  const { label, confirmationLabel, onConfirm, isDanger = false, isDisabled = false } = props
  const { armedValue, arm, disarm } = useTemporaryArming<true>()
  const isArmed = armedValue === true

  function handleClick() {
    if (!isArmed) {
      arm(true)
      return
    }
    disarm()
    onConfirm()
  }

  const classNames = [props.className ?? 'button', isDanger ? 'danger' : '', isArmed ? 'armed' : '']
  return (
    <button
      type="button"
      className={classNames.join(' ').trim()}
      disabled={isDisabled}
      aria-label={isArmed ? undefined : props.ariaLabel}
      onClick={handleClick}
    >
      {isArmed ? confirmationLabel : label}
    </button>
  )
}
