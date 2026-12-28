import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Soldier, Team } from '../../db/schema'
import { RosterList } from './RosterList'

const teams: Team[] = [
  { id: 't1', testId: 'x', name: '10', company: 'א' },
  { id: 't2', testId: 'x', name: '2', company: 'א' },
]
const soldier = (id: string, name: string, teamId: string): Soldier => ({
  id,
  testId: 'x',
  bib: null,
  name,
  teamId,
  gender: 'F',
  isPraying: false,
  limitedFitnessLevel: null,
  updatedAt: 0,
})

describe('RosterList', () => {
  it('lists by team, and quietly marks a repeated name', () => {
    render(
      <RosterList
        testId="x"
        teams={teams}
        isReadOnly={false}
        soldiers={[soldier('a', 'לינוי זליכה', 't1'), soldier('b', 'לינוי זליכה', 't2'), soldier('c', 'אבי כהן', 't2')]}
      />,
    )
    const rows = within(screen.getByRole('list', { name: 'רשומים' }))
      .getAllByRole('listitem')
      .map((row) => row.textContent)
    expect(rows[1]).toBe('צוות 2')
    expect(rows[2]).toContain('אבי כהן')
    expect(rows[4]).toBe('צוות 10')
    expect(screen.getAllByText('בת · שם כפול')).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: 'עריכת אבי כהן' }))
    expect(screen.getByRole('form', { name: 'עריכת אבי כהן' })).toBeInTheDocument()
  })
})
