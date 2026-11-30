import { useTemporaryArming } from './useTemporaryArming'

interface TwoStepButtonProps {
  label: string
  confirmationLabel: string
  onConfirm: () => void
  isDanger?: boolean
  className?: string
}

export function TwoStepButton(props: TwoStepButtonProps) {
  const { label, confirmationLabel, onConfirm, isDanger = false, className: baseClassName = 'control-button' } = props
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

  const className = [baseClassName, isDanger ? 'danger' : '', isArmed ? 'armed' : ''].join(' ').trim()
  return (
    <button type="button" className={className} onClick={handleClick}>
      {isArmed ? confirmationLabel : label}
    </button>
  )
}
