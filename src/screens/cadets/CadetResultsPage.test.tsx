import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { PublishedTest } from '../../publish/publishedResults'
import { CadetResultsPage, type WatchPublishedTests } from './CadetResultsPage'

const NOW = 1_800_000_000_000

function publishedTest(id: string, name: string, testDate: number, publishedUntil = NOW + 3_600_000): PublishedTest {
  return {
    id,
    name,
    testDate,
    publishedUntil,
    rows: [
      { name: 'דנה כהן', team: '11', company: 'א', runSeconds: 905, score: 80, isWalking: false },
      { name: 'אורי לוי', team: '21', company: 'ב', runSeconds: 840, score: 85, isWalking: false },
      { name: 'נועה ברק', team: '12', company: 'א', runSeconds: 3100, score: null, isWalking: true },
    ],
  }
}

function watchWith(tests: PublishedTest[]): WatchPublishedTests {
  return (_token, onChange) => {
    onChange(tests)
    return () => {}
  }
}

function renderPage(tests: PublishedTest[]) {
  render(<CadetResultsPage token={'a'.repeat(32)} watch={watchWith(tests)} now={() => NOW} />)
}

describe('CadetResultsPage', () => {
  it('opens the one shown test and finds a cadet by name', () => {
    renderPage([publishedTest('t1', 'כש"ג אמצע', NOW - 86_400_000)])
    expect(screen.getByRole('heading', { name: 'כש"ג אמצע' })).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'פלוגה א' })).getByText('דנה כהן')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('חיפוש שם'), { target: { value: ' דנה ' } })
    const match = within(screen.getByRole('list', { name: 'תוצאות החיפוש' })).getByRole('listitem')
    expect(match).toHaveTextContent('דנה כהן')
    expect(match).toHaveTextContent('15:05')
    expect(match).toHaveTextContent('ציון 80')
  })

  it('shows walking instead of a score', () => {
    renderPage([publishedTest('t1', 'כש"ג אמצע', NOW)])
    fireEvent.change(screen.getByLabelText('חיפוש שם'), { target: { value: 'נועה' } })
    expect(screen.getByRole('list', { name: 'תוצאות החיפוש' })).toHaveTextContent('הליכה')
  })

  it('lets the cadet choose when several tests are shown, newest first', () => {
    renderPage([publishedTest('t1', 'כש"ג אמצע', NOW - 86_400_000), publishedTest('t2', 'מועד ב', NOW)])
    const choices = screen.getAllByRole('button').map((button) => button.textContent)
    expect(choices[0]).toContain('מועד ב')
    fireEvent.click(screen.getByRole('button', { name: /כש"ג אמצע/ }))
    expect(screen.getByRole('heading', { name: 'כש"ג אמצע' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '→ כל המבחנים' }))
    expect(screen.getByText('בוחרים מבחן:')).toBeInTheDocument()
  })

  it('says the results are not shown when nothing is switched on or it expired', () => {
    renderPage([publishedTest('t1', 'כש"ג אמצע', NOW, NOW - 1)])
    expect(screen.getByText('התוצאות לא מוצגות כרגע')).toBeInTheDocument()
  })

  it('says so when a name is not there', () => {
    renderPage([publishedTest('t1', 'כש"ג אמצע', NOW)])
    fireEvent.change(screen.getByLabelText('חיפוש שם'), { target: { value: 'משה' } })
    expect(screen.getByText(/לא מצאנו את השם/)).toBeInTheDocument()
  })
})
