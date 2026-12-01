import type { Finish, Soldier, TestData } from '../../db/schema'
import { getFirstStartTime } from '../../db/timerSelectors'
import { formatElapsedTime, formatSeconds } from '../../lib/timeFormatting'
import { calculateRunSeconds } from '../../scoring/soldierReports'

interface FinishRowProps {
  testData: TestData
  finish: Finish
  isOpen: boolean
  isReadOnly: boolean
  onToggle: () => void
}

export function FinishRow({ testData, finish, isOpen, isReadOnly, onToggle }: FinishRowProps) {
  const soldier = testData.soldiers.find((candidate) => candidate.bib === finish.bib) ?? null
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
      <span className="finish-time">{describeTime(testData, finish, soldier)}</span>
    </button>
  )
}

function describeTime(testData: TestData, finish: Finish, soldier: Soldier | null): string {
  if (!soldier) return formatElapsedTime(finish.finishedAt - (getFirstStartTime(testData.waves) ?? 0))
  const runSeconds = calculateRunSeconds(testData, soldier)
  return runSeconds === null ? 'הצוות לא זינק' : formatSeconds(runSeconds)
}
