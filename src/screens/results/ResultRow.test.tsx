import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Test } from '../../db/schema'
import type { SoldierReport } from '../../scoring/soldierReports'
import { ResultRow } from './ResultRow'

function staff(overrides: Partial<SoldierReport>): SoldierReport {
  return {
    soldier: { id: 's', name: 'דנה כהן', bib: 3, pushUps: 20, gender: 'F' },
    teamName: '11',
    runSeconds: 900,
    score: { runScore: 95, grade: 'excellent', status: 'passed' },
    combat: null,
    pushUps: 'passed',
    pushUpsScore: 90,
    finalScore: 94,
    ...overrides,
  } as unknown as SoldierReport
}

const rowOf = (report: SoldierReport) => {
  render(<ResultRow report={report} test={{ stage: 'end' } as Test} onOpen={() => {}} />)
  return screen.getByRole('button', { name: 'פרטים על דנה כהן' })
}

describe('ResultRow for staff', () => {
  it('shows the push-ups, the final score and the final status', () => {
    const row = rowOf(staff({}))
    const parts = [...row.querySelectorAll('.result-part')].map((part) => part.textContent)
    expect(parts).toEqual(['15:0095', '2090'])
    expect(within(row).getByText('94').parentElement).toHaveClass('weighted-score', 'is-pass')
    expect(row).toHaveTextContent('עבר')
  })

  it('marks a weighted score of 95 and above as מצטיין', () => {
    const row = rowOf(staff({ finalScore: 95 }))
    expect(within(row).getByText('95', { selector: '.weighted-score b' }).parentElement).toHaveClass('is-excellent')
  })

  it('shows a failed run in red, even with a passing weighted score', () => {
    const failedRun = { runScore: 56, grade: 'pass', status: 'failed' } as SoldierReport['score']
    const row = rowOf(staff({ score: failedRun, pushUpsScore: 100, finalScore: 68 }))
    expect(within(row).getByText('68', { selector: '.weighted-score b' }).parentElement).toHaveClass('is-fail')
  })

  it('never marks one who failed the run as מצטיין', () => {
    const failedRun = { runScore: 56, grade: 'pass', status: 'failed' } as SoldierReport['score']
    const row = rowOf(staff({ score: failedRun, pushUpsScore: 100, finalScore: 96 }))
    expect(within(row).getByText('96', { selector: '.weighted-score b' }).parentElement).toHaveClass('is-fail')
  })

  it('fails on push-ups even after a passed run', () => {
    const row = rowOf(staff({ pushUps: 'failed', pushUpsScore: 40, finalScore: 79 }))
    expect(row).toHaveTextContent('לא עבר שכיבות')
  })

  it('fails on push-ups already before the run, as on the Excel failed list', () => {
    const row = rowOf(
      staff({
        runSeconds: null,
        score: { runScore: null, grade: 'missing', status: 'missingResults' },
        pushUps: 'failed',
        finalScore: null,
        pushUpsScore: 40,
      }),
    )
    expect(row).toHaveTextContent('לא עבר שכיבות')
  })

  it('takes the push-ups as the whole score until the run is in', () => {
    const row = rowOf(
      staff({
        runSeconds: null,
        score: { runScore: null, grade: 'missing', status: 'missingResults' },
        finalScore: null,
        pushUpsScore: 55,
      }),
    )
    const weighted = within(row).getByText('55', { selector: '.weighted-score b' })
    expect(weighted.parentElement).toHaveClass('is-fail')
  })
})
