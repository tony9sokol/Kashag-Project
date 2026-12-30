import type { Finish, Soldier, TestData } from '../db/schema'
import { getFirstStartTime } from '../db/timerSelectors'
import { formatElapsedTime, formatSeconds } from '../lib/timeFormatting'
import { calculateRunSeconds } from '../scoring/soldierReports'

export function findSoldierOfFinish(testData: TestData, finish: Finish): Soldier | null {
  return testData.soldiers.find((soldier) => soldier.bib === finish.bib) ?? null
}

export function describeFinishTime(testData: TestData, finish: Finish, soldier: Soldier | null): string {
  if (!soldier) {
    // A phone that only finishes can record before the start reached it.
    const firstStartTime = getFirstStartTime(testData.waves)
    return firstStartTime === null || finish.finishedAt < firstStartTime
      ? 'ממתין להזנקה'
      : formatElapsedTime(finish.finishedAt - firstStartTime)
  }
  const runSeconds = calculateRunSeconds(testData, soldier)
  return runSeconds === null ? 'הקבוצה לא זינקה' : formatSeconds(runSeconds)
}
