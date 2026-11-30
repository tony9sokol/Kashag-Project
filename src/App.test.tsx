import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'

const COUNTDOWN_MILLISECONDS = 10_000

function addGroups(groupNames: string[]) {
  fireEvent.click(screen.getByRole('button', { name: 'עריכת קבוצות' }))
  for (const groupName of groupNames) {
    fireEvent.change(screen.getByLabelText('שם קבוצה חדשה'), { target: { value: groupName } })
    fireEvent.click(screen.getByRole('button', { name: 'הוספה' }))
  }
  fireEvent.click(screen.getByRole('button', { name: 'סיום עריכה' }))
}

function startGroup(groupName: string) {
  fireEvent.click(screen.getByRole('button', { name: groupName }))
  fireEvent.click(screen.getByRole('button', { name: `הזנקה: ${groupName}` }))
  act(() => vi.advanceTimersByTime(COUNTDOWN_MILLISECONDS + 200))
}

function pressFinish() {
  fireEvent.pointerDown(screen.getByRole('button', { name: /^סיום ?(מספר|אחרי)/ }))
}

describe('App', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 10, 30, 8, 0, 0))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows a countdown and then records finishes from the first start', () => {
    render(<App />)
    addGroups(['first', 'second'])
    fireEvent.click(screen.getByRole('button', { name: 'first' }))
    fireEvent.click(screen.getByRole('button', { name: 'הזנקה: first' }))
    expect(screen.getByRole('timer')).toHaveTextContent('10')

    act(() => vi.advanceTimersByTime(COUNTDOWN_MILLISECONDS + 200))
    act(() => vi.advanceTimersByTime(65_000))
    pressFinish()

    expect(screen.getByRole('list', { name: 'סיומים' })).toHaveTextContent('101:05')
  })

  it('cancels a countdown without starting the group', () => {
    render(<App />)
    addGroups(['first'])
    fireEvent.click(screen.getByRole('button', { name: 'first' }))
    fireEvent.click(screen.getByRole('button', { name: 'הזנקה: first' }))
    fireEvent.click(screen.getByRole('button', { name: 'ביטול הזנקה' }))
    act(() => vi.advanceTimersByTime(COUNTDOWN_MILLISECONDS + 200))

    expect(screen.getByRole('button', { name: /^סיום ?(מספר|אחרי)/ })).toBeDisabled()
  })

  it('requires two presses to undo the last finish', () => {
    render(<App />)
    addGroups(['first'])
    startGroup('first')
    pressFinish()
    pressFinish()

    fireEvent.click(screen.getByRole('button', { name: 'בטל אחרון' }))
    fireEvent.click(screen.getByRole('button', { name: 'לבטל את מספר 2?' }))

    expect(screen.getAllByRole('listitem')).toHaveLength(1)
  })

  it('keeps the measurement after reloading the page', () => {
    const { unmount } = render(<App />)
    addGroups(['first'])
    startGroup('first')
    pressFinish()
    unmount()

    render(<App />)
    expect(screen.getByRole('list', { name: 'סיומים' })).toHaveTextContent('1')
    expect(screen.getByRole('button', { name: /^סיום ?(מספר|אחרי)/ })).toBeEnabled()
  })

  it('ends the measurement and offers a new one', () => {
    render(<App />)
    addGroups(['first'])
    startGroup('first')
    fireEvent.click(screen.getByRole('button', { name: 'סיום מדידה' }))
    fireEvent.click(screen.getByRole('button', { name: 'לחץ שוב לסיום' }))

    expect(screen.getByRole('status')).toHaveTextContent('המדידה הסתיימה')
    expect(screen.getByRole('button', { name: 'מדידה חדשה' })).toBeInTheDocument()
  })
})
