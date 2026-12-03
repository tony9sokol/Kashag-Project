import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Soldier, Team } from '../../db/schema'
import { LIST_CLOSE_DELAY_MILLISECONDS, SoldierSearchField } from './SoldierSearchField'

const team: Team = { id: 'team-3', testId: 'test', name: '3', company: 'א' } as Team
const soldier: Soldier = {
  id: 'soldier-1',
  testId: 'test',
  teamId: team.id,
  name: 'עומר חממי',
  gender: 'M',
  bib: null,
  isPraying: false,
  limitedFitnessLevel: null,
} as Soldier

function renderField(onChoose = vi.fn()) {
  render(<SoldierSearchField soldiers={[soldier]} teams={[team]} noMatchMessage="אין" onChoose={onChoose} />)
  const input = screen.getByLabelText('שם מלא')
  fireEvent.focus(input)
  fireEvent.change(input, { target: { value: 'עומר' } })
  return { input, onChoose }
}

describe('SoldierSearchField', () => {
  afterEach(() => vi.useRealTimers())

  it('still chooses a suggestion tapped right after the input loses focus (iPhone keyboard closing)', () => {
    vi.useFakeTimers()
    const { input, onChoose } = renderField()
    fireEvent.blur(input)
    fireEvent.click(screen.getByRole('button', { name: /עומר חממי/ }))
    expect(onChoose).toHaveBeenCalledWith(soldier)
  })

  it('closes the suggestions a moment after the input loses focus', () => {
    vi.useFakeTimers()
    const { input } = renderField()
    fireEvent.blur(input)
    act(() => vi.advanceTimersByTime(LIST_CLOSE_DELAY_MILLISECONDS))
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('keeps focus in the input when a suggestion is pressed', () => {
    renderField()
    const button = screen.getByRole('button', { name: /עומר חממי/ })
    expect(fireEvent.mouseDown(button)).toBe(false)
    expect(fireEvent.pointerDown(button)).toBe(false)
  })

  it('shows no suggestions before anything is typed', () => {
    render(<SoldierSearchField soldiers={[soldier]} teams={[team]} noMatchMessage="אין" onChoose={vi.fn()} />)
    fireEvent.focus(screen.getByLabelText('שם מלא'))
    expect(screen.queryByRole('listbox')).toBeNull()
  })
})
