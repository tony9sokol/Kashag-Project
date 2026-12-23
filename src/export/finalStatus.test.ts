import { describe, expect, it } from 'vitest'
import type { SoldierReport } from '../scoring/soldierReports'
import { finalOutcome, finalStatusLabel } from './resultsColumns'

function report(
  status: SoldierReport['score']['status'],
  pushUps: SoldierReport['pushUps'],
  grade: SoldierReport['score']['grade'] = 'pass',
) {
  return { score: { status, grade, runScore: 80 }, pushUps } as unknown as SoldierReport
}

describe('final status with push-ups', () => {
  it('waits for push-ups after a passed run, then decides', () => {
    expect(finalStatusLabel(report('passed', 'missing'))).toBe('ממתין לשכיבות')
    expect(finalOutcome(report('passed', 'missing'))).toBeNull()
    expect(finalStatusLabel(report('passed', 'failed'))).toBe('לא עבר שכיבות')
    expect(finalOutcome(report('passed', 'failed'))).toBe('failed')
    expect(finalOutcome(report('passed', 'passed'))).toBe('passed')
    expect(finalOutcome(report('passed', 'exempt'))).toBe('passed')
  })

  it('fails on the run whatever the push-ups', () => {
    expect(finalOutcome(report('failed', 'passed'))).toBe('failed')
    expect(finalOutcome(report('missingResults', 'passed'))).toBeNull()
  })

  it('decides a passed walk by the push-ups, and fails a failed walk whatever the push-ups', () => {
    expect(finalStatusLabel(report('passed', 'missing', 'walking'))).toBe('ממתין לשכיבות')
    expect(finalOutcome(report('passed', 'missing', 'walking'))).toBeNull()
    expect(finalOutcome(report('passed', 'passed', 'walking'))).toBe('passed')
    expect(finalOutcome(report('passed', 'failed', 'walking'))).toBe('failed')
    expect(finalOutcome(report('failed', 'passed', 'walking'))).toBe('failed')
  })
})
