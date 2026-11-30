import { formatElapsedTime } from '../../../shared/timeFormatting'

interface GroupChipProps {
  groupName: string
  startTime: number | null
  currentTime: number
  isSelected: boolean
  isArmedForCancel: boolean
  onStartedClick: () => void
  onWaitingClick: () => void
}

export function GroupChip(props: GroupChipProps) {
  const { groupName, startTime, currentTime, isSelected, isArmedForCancel } = props
  const isStarted = startTime !== null

  return (
    <button
      type="button"
      className={chooseChipClassName(isStarted, isSelected, isArmedForCancel)}
      aria-pressed={isStarted ? undefined : isSelected}
      onClick={isStarted ? props.onStartedClick : props.onWaitingClick}
    >
      <bdi>{groupName}</bdi>
      {isArmedForCancel && <bdi>לבטל הזנקה?</bdi>}
      {isStarted && !isArmedForCancel && (
        <span className="chip-clock">{formatElapsedTime(currentTime - startTime)}</span>
      )}
    </button>
  )
}

function chooseChipClassName(isStarted: boolean, isSelected: boolean, isArmedForCancel: boolean): string {
  if (isArmedForCancel) return 'chip armed'
  if (isStarted) return 'chip started'
  return isSelected ? 'chip selected' : 'chip'
}
