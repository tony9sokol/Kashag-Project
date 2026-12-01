import { fireEvent, render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '../components/toast/ToastProvider'
import { appRoutes } from './routes'

const START_TIME = new Date(2026, 11, 1, 8, 0, 0).getTime()
const COUNTDOWN_MILLISECONDS = 10_000

function renderApp() {
  const router = createMemoryRouter(appRoutes, { initialEntries: ['/'] })
  render(
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>,
  )
}

async function createTestWithTeam() {
  fireEvent.change(await screen.findByLabelText('מבחן חדש'), { target: { value: 'מחזור מרץ' } })
  fireEvent.click(screen.getByRole('button', { name: 'יצירה' }))
  fireEvent.click(await screen.findByRole('link', { name: 'הגדרות' }))
  fireEvent.change(await screen.findByLabelText('שם צוות'), { target: { value: '11' } })
  fireEvent.change(screen.getByLabelText('פלוגה'), { target: { value: 'א' } })
  fireEvent.click(screen.getByRole('button', { name: 'הוספה' }))
  await screen.findByRole('button', { name: 'עריכת צוות 11' })
}

async function registerSoldier(name: string, bib: string) {
  fireEvent.click(screen.getByRole('link', { name: 'רישום' }))
  fireEvent.change(await screen.findByLabelText('מספר'), { target: { value: bib } })
  fireEvent.change(screen.getByLabelText('שם מלא'), { target: { value: name } })
  fireEvent.change(screen.getByLabelText('צוות'), {
    target: { value: screen.getByRole('option', { name: '11 · א' }).getAttribute('value') },
  })
  fireEvent.click(screen.getByRole('radio', { name: 'בן' }))
  fireEvent.click(screen.getByRole('button', { name: 'שמירה' }))
  await within(await screen.findByRole('list', { name: 'רשומים' })).findByText(name)
}

async function runOneFinish() {
  fireEvent.click(screen.getByRole('link', { name: 'טיימר' }))
  fireEvent.click(await screen.findByRole('button', { name: 'א' }))
  fireEvent.click(screen.getByRole('button', { name: 'הזנקה: א' }))
  expect(await screen.findByRole('timer')).toHaveTextContent('10')
  vi.setSystemTime(START_TIME + COUNTDOWN_MILLISECONDS + 700_000)
  const finishButton = await screen.findByRole('button', { name: /מספר 1/ }, { timeout: 3000 })
  fireEvent.pointerDown(finishButton)
  await within(await screen.findByRole('list', { name: 'סיומים' })).findByText('11:40')
}

describe('test day flow', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(START_TIME)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('creates a test, registers, times a run, enters a station and shows results', async () => {
    renderApp()
    await createTestWithTeam()
    await registerSoldier('דנה כהן', '1')
    await runOneFinish()

    fireEvent.click(screen.getByRole('link', { name: 'תחנה' }))
    fireEvent.change(await screen.findByLabelText('שם מלא'), { target: { value: 'דנה כהן' } })
    fireEvent.change(screen.getByLabelText('תוצאה'), { target: { value: '50' } })
    expect(screen.getByText('עובר', { selector: '.grade-badge' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'שמור והבא' }))
    expect(await screen.findByText('חסרים בתחנה: 0')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('link', { name: 'תוצאות' }))
    const table = await screen.findByRole('table', { name: 'טבלת תוצאות' })
    expect(within(table).getByText('11:40')).toBeInTheDocument()
    expect(within(table).getByLabelText('שכיבות סמיכה של דנה כהן')).toHaveValue('50')
  })

  it('refuses to register a bib that is already taken', async () => {
    renderApp()
    await createTestWithTeam()
    await registerSoldier('דנה כהן', '1')
    fireEvent.change(screen.getByLabelText('מספר'), { target: { value: '1' } })
    fireEvent.change(screen.getByLabelText('שם מלא'), { target: { value: 'אורי לוי' } })
    fireEvent.click(screen.getByRole('radio', { name: 'בן' }))
    fireEvent.click(screen.getByRole('button', { name: 'שמירה' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('המספר כבר שייך לדנה כהן')
  })
})
