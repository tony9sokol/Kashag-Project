import type { Finish, Soldier, TestData } from '../db/schema'
import { getFirstStartTime } from '../db/timerSelectors'
import { formatElapsedTime, formatSeconds } from '../lib/timeFormatting'
import { calculateRunSeconds } from '../scoring/soldierReports'

export function findSoldierOfFinish(testData: TestData, finish: Finish): Soldier | null {
  return testData.soldiers.find((soldier) => soldier.bib === finish.bib) ?? null
}

export function describeFinishTime(testData: TestData, finish: Finish, soldier: Soldier | null): string {
  if (!soldier) return formatElapsedTime(finish.finishedAt - (getFirstStartTime(testData.waves) ?? 0))
  const runSeconds = calculateRunSeconds(testData, soldier)
  return runSeconds === null ? 'הקבוצה לא זינקה' : formatSeconds(runSeconds)
}
