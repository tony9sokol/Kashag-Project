import type { Soldier, Test } from '../db/schema'
import { rulesOfTest } from './rules/rulesOfTest'

export type PushUpsStatus = 'missing' | 'exempt' | 'passed' | 'failed'

export const MAXIMUM_PUSH_UPS = 150

export function pushUpsStatus(test: Test, soldier: Soldier): PushUpsStatus {
  if (soldier.isPushUpsExempt) return 'exempt'
  if (soldier.pushUps === null || soldier.pushUps === undefined) return 'missing'
  return soldier.pushUps >= rulesOfTest(test).pushUpsPassFromByGender[soldier.gender] ? 'passed' : 'failed'
}

// Reads what was typed: a whole number from 0 up, or nothing to clear it.
export function parsePushUps(text: string): number | null | 'invalid' {
  const trimmed = text.trim()
  if (trimmed === '') return null
  if (!/^\d+$/.test(trimmed)) return 'invalid'
  const count = Number(trimmed)
  return count > MAXIMUM_PUSH_UPS ? 'invalid' : count
}
