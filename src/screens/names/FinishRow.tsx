import { Icon } from '../../components/Icon'
import type { Finish, TestData } from '../../db/schema'
import { describeFinishTime, findSoldierOfFinish } from '../finishTime'
import { findTeamLabel } from '../teamGrouping'

interface FinishRowProps {
  testData: TestData
  finish: Finish
  isReadOnly: boolean
  onOpen: () => void
}

export function FinishRow({ testData, finish, isReadOnly, onOpen }: FinishRowProps) {
  const soldier = findSoldierOfFinish(testData, finish)
  return (
    <button
      type="button"
      className="row"
      aria-label={`מספר ${finish.bib}${soldier ? ` ${soldier.name}` : ''}`}
      disabled={isReadOnly}
      onClick={onOpen}
    >
      <b className="bib-number">{finish.bib}</b>
      <span className="row-text">
        <span className={soldier ? 'row-title' : 'row-title is-waiting'}>{soldier?.name ?? 'בחירת שם'}</span>
        {soldier && <span className="detail-text">{findTeamLabel(testData.teams, soldier.teamId)}</span>}
      </span>
      <span className="row-time number">{describeFinishTime(testData, finish, soldier)}</span>
      {!isReadOnly && <Icon name="forward" size={18} />}
    </button>
  )
}
