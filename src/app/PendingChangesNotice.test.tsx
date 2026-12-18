import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { setPendingChangeCount } from '../sync/syncStatus'
import { PendingChangesNotice } from './PendingChangesNotice'

afterEach(() => {
  act(() => setPendingChangeCount(0))
  vi.useRealTimers()
})

describe('PendingChangesNotice', () => {
  it('shows changes that stayed unsent for a while, and hides once sent', () => {
    vi.useFakeTimers()
    render(<PendingChangesNotice />)
    act(() => setPendingChangeCount(3))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    act(() => vi.advanceTimersByTime(9000))
    expect(screen.getByRole('status')).toHaveTextContent('3 שינויים שמורים בטלפון וממתינים לשליחה')
    act(() => setPendingChangeCount(0))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
