import type { Finish, TestData } from '../../db/schema'
import { describeFinishTime, findSoldierOfFinish } from '../finishTime'

interface FinishRowProps {
  testData: TestData
  finish: Finish
  isOpen: boolean
  isReadOnly: boolean
  onToggle: () => void
}

export function FinishRow({ testData, finish, isOpen, isReadOnly, onToggle }: FinishRowProps) {
  const soldier = findSoldierOfFinish(testData, finish)
  return (
    <button
      type="button"
      className="finish-row"
      aria-expanded={isOpen}
      aria-label={`מספר ${finish.bib}${soldier ? ` ${soldier.name}` : ''}`}
      disabled={isReadOnly}
      onClick={onToggle}
    >
      <b>{finish.bib}</b>
      <span className={soldier ? 'finish-name' : 'finish-name unassigned'}>{soldier?.name ?? 'שיוך שם'}</span>
      <span className="finish-time">{describeFinishTime(testData, finish, soldier)}</span>
    </button>
  )
}
