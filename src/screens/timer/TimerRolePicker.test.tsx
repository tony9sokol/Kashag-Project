import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { TimerRolePicker } from './TimerRolePicker'
import { readTimerRole } from './timerRole'
import { writeStoredValue } from '../../lib/storage'

describe('TimerRolePicker', () => {
  it('locks the role once the run has begun, and unlocks only on a second press', () => {
    const onChange = vi.fn()
    render(<TimerRolePicker testId="t" role="start" onChange={onChange} isLocked />)
    expect(screen.queryByRole('radio')).toBeNull()
    expect(screen.getByText('רק מזניק')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'שינוי' }))
    expect(screen.queryByRole('radio')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'לחיצה נוספת לשינוי באמצע הריצה' }))
    expect(screen.getAllByRole('radio')).toHaveLength(3)
  })

  it('lets the role be picked freely before the run', () => {
    const onChange = vi.fn()
    render(<TimerRolePicker testId="t" role="both" onChange={onChange} isLocked={false} />)
    fireEvent.click(screen.getByRole('radio', { name: 'רק מזניק' }))
    expect(onChange).toHaveBeenCalledWith('start')
  })

  it('starts a new test with the role this phone took last', () => {
    window.localStorage.clear()
    expect(readTimerRole('new')).toBe('both')
    writeStoredValue('kashag.timerRole.old', 'start')
    writeStoredValue('kashag.timerRole.last', 'start')
    expect(readTimerRole('new')).toBe('start')
    writeStoredValue('kashag.timerRole.new', 'finish')
    expect(readTimerRole('new')).toBe('finish')
  })
})
