import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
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
  render(
    <table>
      <tbody>
        <ResultRow report={report} />
      </tbody>
    </table>,
  )
  return screen.getByRole('row')
}

describe('ResultRow for staff', () => {
  it('shows the push-ups, the final score and the final status', () => {
    const row = rowOf(staff({}))
    expect(row).toHaveTextContent('20 (90)')
    expect(row).toHaveTextContent('94')
    expect(row).toHaveTextContent('עבר')
  })

  it('fails on push-ups even after a passed run', () => {
    const row = rowOf(staff({ pushUps: 'failed', pushUpsScore: 40, finalScore: 79 }))
    expect(row).toHaveTextContent('לא עבר שכיבות')
  })
})
