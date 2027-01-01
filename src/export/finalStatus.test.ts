import { describe, expect, it } from 'vitest'
import type { SoldierReport } from '../scoring/soldierReports'
import { describeMissing, finalOutcome, finalStatusLabel, isExcellentReport, listsOf } from './resultsColumns'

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

describe('what a soldier still lacks, in either order', () => {
  const lacking = (overrides: object) =>
    ({
      score: { status: 'missingResults', grade: 'missing', runScore: null },
      runSeconds: null,
      combat: null,
      pushUps: 'passed',
      timingIssue: 'חסר מספר סיום',
      soldier: { bib: null, limitedFitnessLevel: null },
      ...overrides,
    }) as unknown as SoldierReport
  it('names the run, not a missing finish number, before anyone has run', () => {
    expect(describeMissing(lacking({}), false)).toBe('חסר: ריצה')
    expect(describeMissing(lacking({ pushUps: 'missing' }), false)).toBe('חסר: ריצה, שכיבות סמיכה')
    expect(describeMissing(lacking({}), true)).toBe('חסר מספר סיום')
  })
  it('starts with the כ"מ level, and asks a כ"מ 1 for the walk', () => {
    expect(describeMissing(lacking({ soldier: { bib: null, limitedFitnessLevel: 1 } }), true)).toBe(
      'כ"מ 1 · חסר: הליכה',
    )
    expect(describeMissing(lacking({ soldier: { bib: null, limitedFitnessLevel: 0 } }), true)).toBe(
      'כ"מ 0 · חסר מספר סיום',
    )
    expect(describeMissing(lacking({}), true)).toBe('חסר מספר סיום')
  })

  it('names the push-ups after the run', () => {
    const ran = lacking({
      runSeconds: 900,
      timingIssue: null,
      pushUps: 'missing',
      score: { status: 'passed', grade: 'pass', runScore: 80 },
    })
    expect(describeMissing(ran, true)).toBe('חסר: שכיבות סמיכה')
  })
})

describe('excellent', () => {
  it('needs 95 and a pass: a failed run with 96 is on the failed list only', () => {
    const failed = {
      ...report('failed', 'passed'),
      finalScore: 96,
      soldier: { limitedFitnessLevel: null },
    } as SoldierReport
    const passed = {
      ...report('passed', 'passed'),
      finalScore: 96,
      soldier: { limitedFitnessLevel: null },
    } as SoldierReport
    expect(isExcellentReport(failed)).toBe(false)
    expect(isExcellentReport(passed)).toBe(true)
    const lists = listsOf([failed, passed])
    expect(lists.excellent).toEqual([passed])
    expect(lists.failed).toEqual([failed])
  })
})
