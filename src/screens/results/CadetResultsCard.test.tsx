import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Test } from '../../db/schema'
import { CadetResultsCard } from './CadetResultsCard'

const LINK = 'https://kashag-project.vercel.app/r/0123456789abcdef0123456789abcdef'
const test = { id: 't1', name: 'כש״ג', publishedUntil: null } as unknown as Test

describe('CadetResultsCard', () => {
  it('copies the cadets link', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, { clipboard: { writeText } })
    render(<CadetResultsCard test={test} isReadOnly={false} link={LINK} />)
    fireEvent.click(screen.getByRole('button', { name: 'העתקת הקישור לצוערים' }))
    expect(await screen.findByRole('button', { name: '✓ הקישור הועתק' })).toBeInTheDocument()
    expect(writeText).toHaveBeenCalledWith(LINK)
  })

  it('shows the link to copy by hand when the phone does not allow copying', async () => {
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } })
    render(<CadetResultsCard test={test} isReadOnly={false} link={LINK} />)
    fireEvent.click(screen.getByRole('button', { name: 'העתקת הקישור לצוערים' }))
    expect(await screen.findByText(LINK)).toBeInTheDocument()
  })
})
