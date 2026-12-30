import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Soldier, Team } from '../../db/schema'
import { RosterList } from './RosterList'

const teams: Team[] = [
  { id: 't1', testId: 'x', name: '1', company: 'א' },
  { id: 't2', testId: 'x', name: '2', company: 'א' },
]
const soldier = (id: string, name: string, teamId: string, extra: Partial<Soldier> = {}): Soldier => ({
  id,
  testId: 'x',
  bib: null,
  name,
  teamId,
  gender: 'F',
  isPraying: false,
  limitedFitnessLevel: null,
  updatedAt: 0,
  ...extra,
})

describe('RosterList', () => {
  it('quietly marks a repeated name and shows what tells the records apart', () => {
    render(
      <RosterList
        testId="x"
        teams={teams}
        isReadOnly={false}
        soldiers={[soldier('a', 'לינוי זליכה', 't1', { pushUps: 11 }), soldier('b', 'לינוי זליכה', 't2', { bib: 4 })]}
      />,
    )
    expect(screen.getAllByText('בת · שם כפול')).toHaveLength(2)
    // Each record under its own team.
    const recordOf = (team: string) => within(screen.getByText(team).closest('li')!)
    fireEvent.click(recordOf('פלוגה א · צוות 1').getByRole('button'))
    expect(screen.getByText('בלי מספר · 11 שכיבות')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'סגירה' }))
    fireEvent.click(recordOf('פלוגה א · צוות 2').getByRole('button'))
    expect(screen.getByRole('form', { name: 'עריכת לינוי זליכה' })).toBeInTheDocument()
  })
})
