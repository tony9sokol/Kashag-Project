import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { lockPublishedTest, type CadetResult, type PublishedTest } from '../../publish/publishedResults'
import { CadetResultsPage, type WatchPublishedTests } from './CadetResultsPage'

const NOW = 1_800_000_000_000

function result(name: string, extra: Partial<CadetResult>): CadetResult {
  return {
    name,
    team: '11',
    company: 'א',
    gender: 'M',
    runSeconds: 905,
    score: 80,
    isWalking: false,
    rank: 2,
    rankedCount: 2,
    passUpToSeconds: 975,
    ...extra,
  }
}

const RESULTS = [
  result('דנה כהן', { gender: 'F', runSeconds: 1100, score: 85, rank: 1, rankedCount: 1, passUpToSeconds: 1200 }),
  result('אורי לוי', { team: '21', company: 'ב', runSeconds: 840, score: 100, rank: 1 }),
  result('נועה ברק', { gender: 'F', runSeconds: 3100, score: null, isWalking: true, rank: null }),
  result('גל לוחם', {
    runSeconds: 760,
    score: 80,
    combat: {
      track: 'מובחר ב׳',
      threshold: 72,
      events: [
        { label: '2×150', value: '0:53', score: 75 },
        { label: 'מתח', value: '8', score: 65 },
        { label: 'לחיצת חזה', value: '7', score: 65 },
        { label: 'טראפ בר', value: '6', score: 70 },
      ],
      finalScore: 72,
      isPassed: true,
    },
  }),
]

function publishedTest(id: string, name: string, testDate: number, publishedUntil = NOW + 3_600_000) {
  return lockPublishedTest({ id, name, testDate, publishedUntil }, RESULTS)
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

function lookUp(name: string) {
  fireEvent.change(screen.getByLabelText('שם מלא (פרטי ומשפחה)'), { target: { value: name } })
  fireEvent.click(screen.getByRole('button', { name: 'הצג' }))
}

describe('CadetResultsPage', () => {
  it('shows only the result of the full name typed, in any word order', async () => {
    renderPage([await publishedTest('t1', 'כש"ג אמצע', NOW - 86_400_000)])
    expect(screen.getByRole('heading', { name: 'התוצאה שלך בכש"ג אמצע' })).toBeInTheDocument()
    expect(screen.queryByText('אורי לוי')).not.toBeInTheDocument()

    lookUp(' כהן  דנה ')
    const shown = await screen.findByRole('region', { name: 'התוצאה' })
    expect(shown).toHaveTextContent('דנה כהן')
    expect(shown).toHaveTextContent('18:20')
    expect(shown).toHaveTextContent('85')
    expect(shown).toHaveTextContent('1/1')
    expect(shown).toHaveTextContent('מקום בין הצוערות')
    expect(shown).toHaveTextContent('עברת את הסף')
    expect(shown).not.toHaveTextContent('אורי')
  })

  it('does not open a result from part of a name', async () => {
    renderPage([await publishedTest('t1', 'כש"ג אמצע', NOW)])
    lookUp('דנה')
    expect(await screen.findByText(/לא מצאנו את השם/)).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'התוצאה' })).not.toBeInTheDocument()
  })

  it('shows walking instead of a score, and a full score', async () => {
    renderPage([await publishedTest('t1', 'כש"ג אמצע', NOW)])
    lookUp('נועה ברק')
    expect(await screen.findByRole('region', { name: 'התוצאה' })).toHaveTextContent('הליכה')
    fireEvent.click(screen.getByRole('button', { name: 'בדיקת שם אחר' }))
    lookUp('אורי לוי')
    expect(await screen.findByRole('region', { name: 'התוצאה' })).toHaveTextContent('ציון מלא')
  })

  it('lets the cadet choose when several tests are shown, newest first', async () => {
    renderPage([await publishedTest('t1', 'כש"ג אמצע', NOW - 86_400_000), await publishedTest('t2', 'מועד ב', NOW)])
    const choices = screen.getAllByRole('button').map((button) => button.textContent)
    expect(choices[0]).toContain('מועד ב')
    fireEvent.click(screen.getByRole('button', { name: /כש"ג אמצע/ }))
    expect(screen.getByRole('heading', { name: 'התוצאה שלך בכש"ג אמצע' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'מבחן אחר' }))
    expect(within(document.body).getByRole('button', { name: /מועד ב/ })).toBeInTheDocument()
  })

  it('says the results are not shown when nothing is switched on or it expired', async () => {
    renderPage([await publishedTest('t1', 'כש"ג אמצע', NOW, NOW - 1)])
    expect(screen.getByText('התוצאות לא מוצגות כרגע')).toBeInTheDocument()
  })

  it('shows a combat soldier their exercises, final score and threshold', async () => {
    renderPage([await publishedTest('t1', 'כש"ג סוף', NOW)])
    lookUp('גל לוחם')
    const shown = await screen.findByRole('region', { name: 'התוצאה' })
    expect(shown).toHaveTextContent('ציון סף')
    expect(shown).toHaveTextContent('72')
    expect(shown).toHaveTextContent('לחיצת חזה · 7')
    expect(shown).toHaveTextContent('ציון סופי')
    expect(shown).toHaveTextContent('עברת את הסף')
    expect(shown).not.toHaveTextContent('מתחת לסף')
  })
})
