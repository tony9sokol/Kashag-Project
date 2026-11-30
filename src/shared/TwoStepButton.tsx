import { useTemporaryArming } from './useTemporaryArming'

interface TwoStepButtonProps {
  label: string
  confirmationLabel: string
  onConfirm: () => void
  isDanger?: boolean
}

export function TwoStepButton({ label, confirmationLabel, onConfirm, isDanger = false }: TwoStepButtonProps) {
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

  const className = ['control-button', isDanger ? 'danger' : '', isArmed ? 'armed' : ''].join(' ').trim()
  return (
    <button type="button" className={className} onClick={handleClick}>
      {isArmed ? confirmationLabel : label}
    </button>
  )
}
