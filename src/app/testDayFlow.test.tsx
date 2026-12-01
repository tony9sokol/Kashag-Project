import { fireEvent, render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '../components/toast/ToastProvider'
import { appRoutes } from './routes'

const START_TIME = new Date(2026, 11, 1, 8, 0, 0).getTime()
const FIRST_WAVE_START = START_TIME + 10_000
const SECOND_WAVE_PRESS = START_TIME + 50_000
const SECOND_WAVE_START = SECOND_WAVE_PRESS + 10_000

function renderApp() {
  const router = createMemoryRouter(appRoutes, { initialEntries: ['/'] })
  render(
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>,
  )
}

async function createTestWithTeams() {
  fireEvent.change(await screen.findByLabelText('מבחן חדש'), { target: { value: 'מחזור מרץ' } })
  fireEvent.click(screen.getByRole('button', { name: 'יצירה' }))
  fireEvent.click(await screen.findByRole('link', { name: 'הגדרות' }))
  await addTeam('11', 'א')
  await addTeam('21', 'ב')
}

async function addTeam(teamName: string, company: string) {
  fireEvent.change(await screen.findByLabelText('שם צוות'), { target: { value: teamName } })
  fireEvent.change(screen.getByLabelText('פלוגה'), { target: { value: company } })
  fireEvent.click(screen.getByRole('button', { name: 'הוספה' }))
  await screen.findByRole('button', { name: `עריכת צוות ${teamName}` })
}

async function registerSoldier(name: string, teamOption: string) {
  fireEvent.click(screen.getByRole('link', { name: 'רישום' }))
  fireEvent.change(await screen.findByLabelText('שם מלא'), { target: { value: name } })
  fireEvent.change(screen.getByLabelText('צוות'), {
    target: { value: screen.getByRole('option', { name: teamOption }).getAttribute('value') },
  })
  fireEvent.click(screen.getByRole('radio', { name: 'בן' }))
  fireEvent.click(screen.getByRole('button', { name: 'שמירה' }))
  await within(await screen.findByRole('list', { name: 'רשומים' })).findByText(name)
}

async function startWave(company: string, pressTime: number) {
  vi.setSystemTime(pressTime)
  fireEvent.click(await screen.findByRole('button', { name: company }))
  fireEvent.click(screen.getByRole('button', { name: `הזנקה: ${company}` }))
  expect(await screen.findByRole('timer')).toHaveTextContent('10')
}

async function runTwoWaves() {
  fireEvent.click(screen.getByRole('link', { name: 'טיימר' }))
  await startWave('א', START_TIME)
  await startWave('ב', SECOND_WAVE_PRESS)
}

async function pressFinish(finishTime: number, expectedBib: number) {
  vi.setSystemTime(finishTime)
  fireEvent.pointerDown(await screen.findByRole('button', { name: `סיוםמספר ${expectedBib}` }, { timeout: 3000 }))
  await screen.findByRole('button', { name: `סיוםמספר ${expectedBib + 1}` })
}

async function openTab(label: string) {
  fireEvent.click(screen.getByRole('link', { name: label }))
  await screen.findByRole('link', { name: label, current: 'page' })
}

async function assignName(bib: number, name: string) {
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^מספר ${bib}( |$)`) }))
  fireEvent.change(within(screen.getByRole('list', { name: 'סיומים' })).getByLabelText('שם מלא'), {
    target: { value: name },
  })
  await screen.findByRole('button', { name: `מספר ${bib} ${name}` })
}

describe('test day flow', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(START_TIME)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('times from the wave of the soldier given to a finish number', async () => {
    renderApp()
    await createTestWithTeams()
    await registerSoldier('דנה כהן', 'צוות 11 · פלוגה א')
    await registerSoldier('אורי לוי', 'צוות 21 · פלוגה ב')
    await runTwoWaves()
    await pressFinish(SECOND_WAVE_START + 650_000, 1)

    await openTab('שמות')
    expect(screen.getByRole('button', { name: 'מספר 1' })).toHaveTextContent('11:40')
    await assignName(1, 'אורי לוי')
    expect(screen.getByRole('button', { name: 'מספר 1 אורי לוי' })).toHaveTextContent('10:50')

    await openTab('טיימר')
    const timerFinishes = screen.getByRole('list', { name: 'סיומים' })
    expect(within(timerFinishes).getByText('אורי לוי')).toBeInTheDocument()
    expect(within(timerFinishes).queryByRole('button')).not.toBeInTheDocument()

    await openTab('תוצאות')
    const table = await screen.findByRole('table', { name: 'טבלת תוצאות' })
    expect(within(table).getByText('10:50')).toBeInTheDocument()
  })

  it('moves a number to another soldier and frees it on undo', async () => {
    renderApp()
    await createTestWithTeams()
    await registerSoldier('דנה כהן', 'צוות 11 · פלוגה א')
    await registerSoldier('אורי לוי', 'צוות 21 · פלוגה ב')
    await runTwoWaves()
    await pressFinish(FIRST_WAVE_START + 700_000, 1)
    await pressFinish(FIRST_WAVE_START + 710_000, 2)

    await openTab('שמות')
    await assignName(2, 'דנה כהן')
    await assignName(2, 'אורי לוי')
    expect(screen.getByRole('button', { name: 'מספר 2 אורי לוי' })).toBeInTheDocument()

    await openTab('טיימר')
    fireEvent.click(screen.getByRole('button', { name: 'בטל אחרון' }))
    fireEvent.click(screen.getByRole('button', { name: 'לבטל את מספר 2?' }))
    await pressFinish(FIRST_WAVE_START + 720_000, 2)
    await openTab('שמות')
    expect(screen.getByRole('button', { name: 'מספר 2' })).toHaveTextContent('שיוך שם')
  })
})
