import { fireEvent, render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '../components/toast/ToastProvider'
import { database } from '../db/database'
import { getDeviceId } from '../db/deviceId'
import { recordFinish } from '../db/timerRepository'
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

const ROSTER_CSV = ['שם מלא,צוות,פלוגה,מין,מתפלל,כ"מ', 'דנה כהן,11,א,בת,', 'אורי לוי,21,ב,בן,'].join('\n')

async function createTestWithRoster() {
  fireEvent.change(await screen.findByLabelText('מבחן חדש'), { target: { value: 'מחזור מרץ' } })
  fireEvent.click(screen.getByRole('button', { name: 'יצירה' }))
  const fileInput = await screen.findByLabelText('קובץ רשימה')
  fireEvent.change(fileInput, { target: { files: [new File([ROSTER_CSV], 'roster.csv', { type: 'text/csv' })] } })
  expect(await screen.findByText(/2 חיילים בקובץ: 2 חדשים, 0 נשארים, 0 יוסרו/)).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'טעינת הרשימה' }))
  const roster = await screen.findByRole('list', { name: 'רשומים' })
  await within(roster).findByText('דנה כהן')
  expect(within(roster).getByText('אורי לוי')).toBeInTheDocument()
}

async function startWave(company: string, pressTime: number) {
  vi.setSystemTime(pressTime)
  fireEvent.click(await screen.findByRole('button', { name: company }))
  fireEvent.click(screen.getByRole('button', { name: `הזנקה: ${company}` }))
  expect(await screen.findByRole('timer', { name: 'ספירה לאחור להזנקה' })).toHaveTextContent('10')
}

async function runTwoWaves() {
  fireEvent.click(screen.getByRole('link', { name: 'טיימר' }))
  await screen.findByRole('button', { name: 'א' })
  expect(screen.queryByRole('button', { name: '11' })).not.toBeInTheDocument()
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
    await createTestWithRoster()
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
    await createTestWithRoster()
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

  it('opens the next number without a name with the field ready, after a name is chosen', async () => {
    renderApp()
    await createTestWithRoster()
    await runTwoWaves()
    await pressFinish(SECOND_WAVE_START + 700_000, 1)
    await pressFinish(SECOND_WAVE_START + 710_000, 2)

    await openTab('שמות')
    fireEvent.click(screen.getByRole('button', { name: 'מספר 1' }))
    const firstField = screen.getByLabelText('שם מלא')
    expect(firstField).toHaveFocus()
    fireEvent.change(firstField, { target: { value: 'דנה כהן' } })

    await screen.findByRole('button', { name: 'מספר 1 דנה כהן' })
    expect(screen.getByRole('button', { name: 'מספר 2' })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByLabelText('שם מלא')).toHaveFocus()
    expect(screen.getByLabelText('שם מלא')).toHaveValue('')
  })

  it('tells when a soldier is moved from another number', async () => {
    renderApp()
    await createTestWithRoster()
    await runTwoWaves()
    await pressFinish(FIRST_WAVE_START + 700_000, 1)
    await pressFinish(FIRST_WAVE_START + 710_000, 2)

    await openTab('שמות')
    await assignName(1, 'דנה כהן')
    await assignName(2, 'דנה כהן')
    expect(await screen.findByText('דנה כהן קיבל/ה את מספר 2 (הועבר ממספר 1)')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'מספר 1' })).toHaveTextContent('שיוך שם')
  })

  it('starts everyone in one wave with one choice', async () => {
    renderApp()
    await createTestWithRoster()
    fireEvent.click(screen.getByRole('link', { name: 'טיימר' }))
    vi.setSystemTime(START_TIME)
    fireEvent.click(await screen.findByRole('button', { name: 'כולם ביחד' }))
    expect(screen.getByRole('button', { name: 'א' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'ב' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'הזנקה: כולם' }))
    expect(await screen.findByRole('timer', { name: 'ספירה לאחור להזנקה' })).toHaveTextContent('10')

    const waves = await database.startWaves.toArray()
    expect(waves).toHaveLength(1)
    // One open start: the listed teams and anyone added later all belong to it.
    expect(waves[0]).toMatchObject({ teamIds: [], markGroups: [], companies: [], label: 'כולם' })
    expect(screen.queryByRole('button', { name: 'כולם ביחד' })).not.toBeInTheDocument()
  })

  it('adds a runner who is not on the list straight from a finish number', async () => {
    renderApp()
    await createTestWithRoster()
    await runTwoWaves()
    await pressFinish(SECOND_WAVE_START + 700_000, 1)

    await openTab('שמות')
    fireEvent.click(screen.getByRole('button', { name: 'מספר 1' }))
    fireEvent.change(screen.getByLabelText('שם מלא'), { target: { value: 'רונית  שחר' } })
    fireEvent.click(screen.getByRole('button', { name: /הוספת "רונית שחר"/ }))

    const form = screen.getByRole('form', { name: 'חייל חדש למספר 1' })
    const addButton = within(form).getByRole('button', { name: 'הוספה ומספר 1' })
    // Saving with something missing marks each missing part instead of doing nothing.
    fireEvent.click(addButton)
    expect(await within(form).findByText('בוחרים בן או בת')).toBeInTheDocument()
    expect(within(form).getByText('בוחרים עם מי זינק/ה')).toBeInTheDocument()
    fireEvent.click(within(form).getByRole('radio', { name: 'בת' }))
    expect(within(form).queryByText('בוחרים בן או בת')).not.toBeInTheDocument()
    // Two waves started, so the runner's wave sets the time.
    fireEvent.click(within(within(form).getByRole('radiogroup', { name: 'זינק/ה עם' })).getByRole('radio', { name: 'ב' }))
    fireEvent.change(within(form).getByLabelText('גדוד (לא חובה)'), { target: { value: 'רימון' } })
    fireEvent.change(within(form).getByLabelText('הערות (לא חובה)'), { target: { value: 'פקטור 2' } })
    fireEvent.click(addButton)

    expect(await screen.findByText('רונית שחר נוסף/ה וקיבל/ה את מספר 1')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'מספר 1 רונית שחר' })).toBeInTheDocument()
    const runner = (await database.soldiers.toArray()).find((soldier) => soldier.name === 'רונית שחר')
    expect(runner).toMatchObject({ bib: 1, gender: 'F', battalion: 'רימון', notes: 'פקטור 2' })

    await openTab('תוצאות')
    expect(await screen.findByText('רונית שחר')).toBeInTheDocument()
    expect(screen.getAllByText('11:40').length).toBeGreaterThan(0)
  })

  it('does not offer to add a name that is already on the list', async () => {
    renderApp()
    await createTestWithRoster()
    await runTwoWaves()
    await pressFinish(FIRST_WAVE_START + 700_000, 1)
    await openTab('שמות')
    fireEvent.click(screen.getByRole('button', { name: 'מספר 1' }))
    fireEvent.change(screen.getByLabelText('שם מלא'), { target: { value: 'דנה' } })
    expect(screen.getByRole('button', { name: /הוספת "דנה"/ })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('שם מלא'), { target: { value: 'דנה כה' } })
    expect(screen.queryByRole('button', { name: /הוספת "דנה כהן"/ })).toBeNull()
  })

  it('records push-ups by team, moving to the next soldier on Enter', async () => {
    renderApp()
    await createTestWithRoster()
    fireEvent.click(screen.getByRole('link', { name: 'כוח' }))
    expect(await screen.findByText('0/2')).toBeInTheDocument()

    const first = screen.getByLabelText('שכיבות סמיכה של דנה כהן')
    first.focus()
    fireEvent.change(first, { target: { value: '5' } })
    fireEvent.keyDown(first, { key: 'Enter' })
    const second = screen.getByLabelText('שכיבות סמיכה של אורי לוי')
    await vi.waitFor(() => expect(second).toHaveFocus())
    fireEvent.change(second, { target: { value: '20' } })
    fireEvent.keyDown(second, { key: 'Enter' })

    expect(await screen.findByText('2/2')).toBeInTheDocument()
    expect(screen.getByText('מתחת לסף · ציון 55')).toBeInTheDocument()
    expect(screen.getByText('עבר · ציון 70')).toBeInTheDocument()
    const saved = await database.soldiers.toArray()
    expect(Object.fromEntries(saved.map((soldier) => [soldier.name, soldier.pushUps]))).toEqual({
      'דנה כהן': 5,
      'אורי לוי': 20,
    })

    fireEvent.click(screen.getByRole('button', { name: /^א · 11$|^צוות 11$/ }))
    expect(screen.queryByLabelText('שכיבות סמיכה של אורי לוי')).not.toBeInTheDocument()
  })

  it('starts praying men and praying women apart, instead of one praying start', async () => {
    renderApp()
    await createTestWithRoster()
    fireEvent.click(screen.getByRole('link', { name: 'טיימר' }))
    for (const mark of ['מתפלל/ת', 'מתפללים', 'מתפללות'])
      expect(await screen.findByRole('button', { name: mark })).toBeInTheDocument()
    await startWave('מתפללים', START_TIME)
    const [wave] = await database.startWaves.toArray()
    expect(wave).toMatchObject({ markGroups: ['מתפללים'], label: 'מתפללים' })
    // Once the men started apart, the women start on their own, not in a start of both.
    vi.setSystemTime(SECOND_WAVE_PRESS)
    expect(await screen.findByRole('button', { name: 'מתפללות' }, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'מתפלל/ת' })).not.toBeInTheDocument()
  })

  it('offers companies א to ו and the companies of the list, listed or not', async () => {
    renderApp()
    await createTestWithRoster()
    fireEvent.click(screen.getByRole('link', { name: 'טיימר' }))
    vi.setSystemTime(START_TIME)
    for (const company of ['א', 'ב', 'ג', 'ד', 'ה', 'ו'])
      expect(await screen.findByRole('button', { name: company })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'ד' }))
    fireEvent.click(screen.getByRole('button', { name: 'הזנקה: ד' }))
    await screen.findByRole('timer', { name: 'ספירה לאחור להזנקה' })
    const [wave] = await database.startWaves.toArray()
    expect(wave).toMatchObject({ companies: ['ד'], teamIds: [], label: 'ד' })
    expect(screen.queryByRole('button', { name: 'ד' })).not.toBeInTheDocument()
  })

  it('lets a phone on both finish when another phone started the waves', async () => {
    renderApp()
    await createTestWithRoster()
    await runTwoWaves()
    const testId = (await database.tests.toArray())[0].id
    // The phone that started took the timer; this phone still records.
    await database.tests.update(testId, { timerDeviceId: 'other-phone' })
    expect(await recordFinish(testId)).toBe(1)
    expect((await database.tests.get(testId))?.timerDeviceId).toBe(getDeviceId())
    // When another phone also records, this one says so.
    await database.finishes.add({ id: 'other', testId, bib: 2, finishedAt: Date.now(), deviceId: 'other-phone', deletedAt: null })
    expect(await screen.findByText('טלפון אחר גם רושם הגעות במדידה הזו. כדאי שרק טלפון אחד יעצור.')).toBeInTheDocument()
  })

  it('scores a combat soldier by their track once every exercise is in', async () => {
    renderApp()
    await createTestWithRoster()
    await runTwoWaves()
    await pressFinish(SECOND_WAVE_START + 830_000, 1)
    const orly = (await database.soldiers.toArray()).find((soldier) => soldier.name === 'אורי לוי')!
    await database.soldiers.update(orly.id, { bib: 1, roleType: 'מיוחדות' })

    await openTab('כוח')
    const sprint = await screen.findByLabelText('2×150 של אורי לוי')
    expect(screen.getByText('מובחר ב׳ · סף 72')).toBeInTheDocument()
    sprint.focus()
    fireEvent.change(sprint, { target: { value: '53' } })
    fireEvent.keyDown(sprint, { key: 'Enter' })
    for (const [label, value] of [
      ['מתח', '8'],
      ['לחיצת חזה', '7'],
      ['טראפ בר', '6'],
    ] as const) {
      const input = screen.getByLabelText(`${label} של אורי לוי`)
      await vi.waitFor(() => expect(input).toHaveFocus())
      fireEvent.change(input, { target: { value } })
      fireEvent.keyDown(input, { key: 'Enter' })
    }
    // Ran 13:50 (66), sprint 0:53 (75), pull-ups 8 (65), bench 7 (65), trap bar 6 (70): 67.
    expect(await screen.findByText('לא עבר · ציון 67 (סף 72)')).toBeInTheDocument()
  })
})
