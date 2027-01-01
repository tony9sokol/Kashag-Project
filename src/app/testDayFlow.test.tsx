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
  fireEvent.click(await screen.findByRole('button', { name: 'מבחן חדש' }))
  fireEvent.change(screen.getByLabelText('שם המבחן'), { target: { value: 'מחזור מרץ' } })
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
  // The first start is the whole screen; later ones open above the finish button.
  if (pressTime !== START_TIME) fireEvent.click(await screen.findByRole('button', { name: /^הזנקה נוספת/ }))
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
  fireEvent.click(screen.getByRole('button', { name: /^כל המספרים/ }))
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^מספר ${bib}( |$)`) }))
  fireEvent.change(screen.getByLabelText('שם מלא'), {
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
    // Naming is only on the names screen; the one button here undoes the last number.
    expect(within(timerFinishes).getAllByRole('button')).toHaveLength(1)
    expect(within(timerFinishes).getByRole('button', { name: 'ביטול מספר 1' })).toBeInTheDocument()

    await openTab('תוצאות')
    const table = await screen.findByRole('list', { name: 'תוצאות החיילים' })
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
    fireEvent.click(screen.getByRole('button', { name: 'ביטול מספר 2' }))
    fireEvent.click(screen.getByRole('button', { name: 'לבטל את מספר 2?' }))
    await pressFinish(FIRST_WAVE_START + 720_000, 2)
    await openTab('שמות')
    expect(screen.getByRole('button', { name: 'מספר 2' })).toHaveTextContent('בחירת שם')
  })

  it('names numbers in any order without leaving the naming screen', async () => {
    renderApp()
    await createTestWithRoster()
    await runTwoWaves()
    await pressFinish(SECOND_WAVE_START + 700_000, 1)
    await pressFinish(SECOND_WAVE_START + 710_000, 2)
    await pressFinish(SECOND_WAVE_START + 720_000, 3)

    await openTab('שמות')
    fireEvent.click(screen.getByRole('button', { name: 'שיוך שמות' }))
    fireEvent.click(screen.getByRole('button', { name: 'מעבר למספר 3' }))
    const firstField = screen.getByLabelText('שם מלא')
    expect(firstField).toHaveFocus()
    fireEvent.change(firstField, { target: { value: 'דנה כהן' } })

    await screen.findByText('דנה כהן קיבל/ה את מספר 3')
    // No number is guessed for the next in line: a full name typed now goes to nobody.
    expect(screen.getByRole('dialog', { name: 'בחירת מספר לשיוך' })).toBeInTheDocument()
    await vi.waitFor(() => expect(screen.queryByRole('button', { name: 'מעבר למספר 3' })).not.toBeInTheDocument())
    // The same element, so the iPhone keyboard has no reason to close.
    expect(screen.getByLabelText('שם מלא')).toBe(firstField)
    expect(screen.getByLabelText('שם מלא')).toHaveFocus()
    expect(firstField).toHaveValue('')
    fireEvent.change(firstField, { target: { value: 'אורי לוי' } })
    expect((await database.soldiers.toArray()).filter((soldier) => soldier.bib !== null)).toHaveLength(1)
    // The name waits for its number.
    fireEvent.click(screen.getByRole('button', { name: 'מעבר למספר 1' }))
    expect(firstField).toHaveValue('אורי לוי')
    expect(firstField).toHaveFocus()
    fireEvent.click(screen.getByRole('button', { name: /^אורי לוי/ }))
    await screen.findByText('אורי לוי קיבל/ה את מספר 1')
    expect(firstField).toHaveValue('')

    // Typing a number goes to it too, also one that already has a name.
    fireEvent.change(firstField, { target: { value: '3' } })
    fireEvent.click(screen.getByRole('button', { name: 'מעבר למספר 3' }))
    expect(screen.getByRole('dialog', { name: 'שיוך שם למספר 3' })).toHaveTextContent('עכשיו: דנה כהן')
    expect(firstField).toHaveValue('')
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
    expect(screen.getByRole('button', { name: 'מספר 1' })).toHaveTextContent('בחירת שם')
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
    fireEvent.click(
      within(within(form).getByRole('radiogroup', { name: 'זינק/ה עם' })).getByRole('radio', { name: 'ב' }),
    )
    fireEvent.change(within(form).getByLabelText('גדוד (לא חובה)'), { target: { value: 'רימון' } })
    fireEvent.change(within(form).getByLabelText('הערות (לא חובה)'), { target: { value: 'פקטור 2' } })
    fireEvent.click(addButton)

    expect(await screen.findByText('רונית שחר נוסף/ה וקיבל/ה את מספר 1')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /^כל המספרים/ }))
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
    expect(await screen.findByText('0 מתוך 2 הוזנו')).toBeInTheDocument()

    const first = screen.getByLabelText('שכיבות סמיכה של דנה כהן')
    first.focus()
    fireEvent.change(first, { target: { value: '5' } })
    fireEvent.keyDown(first, { key: 'Enter' })
    const second = screen.getByLabelText('שכיבות סמיכה של אורי לוי')
    await vi.waitFor(() => expect(second).toHaveFocus())
    fireEvent.change(second, { target: { value: '20' } })
    fireEvent.keyDown(second, { key: 'Enter' })

    expect(await screen.findByText('2 מתוך 2 הוזנו')).toBeInTheDocument()
    const [danaRow, orlyRow] = within(screen.getByRole('list', { name: 'שכיבות סמיכה' })).getAllByRole('listitem')
    expect(danaRow).toHaveTextContent('לא עבר')
    expect(danaRow).toHaveTextContent('ציון 55')
    expect(orlyRow).not.toHaveTextContent('לא עבר')
    expect(orlyRow).toHaveTextContent('עבר')
    expect(orlyRow).toHaveTextContent('ציון 70')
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
    fireEvent.click(await screen.findByRole('button', { name: /^הזנקה נוספת/ }, { timeout: 3000 }))
    expect(await screen.findByRole('button', { name: 'מתפללות' })).toBeInTheDocument()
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
    vi.setSystemTime(FIRST_WAVE_START + 1000)
    fireEvent.click(await screen.findByRole('button', { name: /^הזנקה נוספת/ }))
    expect(screen.getByRole('button', { name: 'א' })).toBeInTheDocument()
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
    await database.finishes.add({
      id: 'other',
      testId,
      bib: 2,
      finishedAt: Date.now(),
      deviceId: 'other-phone',
      deletedAt: null,
    })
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
    expect(screen.getByText(/מובחר ב׳, סף 72/)).toBeInTheDocument()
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
    expect(await screen.findByText(/ציון 67 · מובחר ב׳, סף 72/)).toBeInTheDocument()
    expect(within(screen.getByRole('list', { name: 'תרגילי לוחמים' })).getByText('לא עבר')).toBeInTheDocument()
  })

  it('keeps the finish button working while another wave counts down', async () => {
    renderApp()
    await createTestWithRoster()
    fireEvent.click(screen.getByRole('link', { name: 'טיימר' }))
    await startWave('א', START_TIME)
    await startWave('ב', SECOND_WAVE_PRESS)
    // Still counting down for ב, and someone from א arrives.
    fireEvent.pointerDown(screen.getByRole('button', { name: 'סיוםמספר 1' }))
    expect(await screen.findByRole('button', { name: 'סיוםמספר 2' })).toBeEnabled()
    expect(screen.getByRole('timer', { name: 'ספירה לאחור להזנקה' })).toBeInTheDocument()
    expect(await database.finishes.count()).toBe(1)
  })

  it('never undoes a number that arrived after the first tap on undo', async () => {
    renderApp()
    await createTestWithRoster()
    await runTwoWaves()
    await pressFinish(SECOND_WAVE_START + 700_000, 1)
    fireEvent.click(screen.getByRole('button', { name: 'ביטול מספר 1' }))
    await pressFinish(SECOND_WAVE_START + 701_000, 2)
    // The first tap was for number 1, so number 2 asks from the start.
    fireEvent.click(screen.getByRole('button', { name: 'ביטול מספר 2' }))
    expect(screen.getByRole('button', { name: 'לבטל את מספר 2?' })).toBeInTheDocument()
    expect((await database.finishes.toArray()).every((finish) => finish.deletedAt === null)).toBe(true)
  })

  it('cancels a started wave from its own window', async () => {
    renderApp()
    await createTestWithRoster()
    await runTwoWaves()
    await pressFinish(SECOND_WAVE_START + 700_000, 1)
    fireEvent.click(
      await within(await screen.findByRole('list', { name: 'הזנקות' })).findByRole('button', { name: /^פלוגה ב/ }),
    )
    fireEvent.click(
      within(screen.getByRole('dialog', { name: 'פלוגה ב' })).getByRole('button', { name: 'ביטול ההזנקה' }),
    )
    await vi.waitFor(async () =>
      expect((await database.startWaves.toArray()).filter((wave) => wave.cancelledAt !== null)).toHaveLength(1),
    )
    expect(await database.finishes.count()).toBe(1)
  })

  it('can end the measurement while a listed company never started', async () => {
    renderApp()
    await createTestWithRoster()
    fireEvent.click(screen.getByRole('link', { name: 'טיימר' }))
    await startWave('א', START_TIME)
    await pressFinish(START_TIME + 700_000, 1)
    expect(screen.getByText('עוד לא זינקו: ב')).toBeInTheDocument()
    // Also while the next start is being chosen, next to the clocks of whoever is running.
    fireEvent.click(screen.getByRole('button', { name: 'הזנקה נוספת' }))
    expect(screen.getByRole('list', { name: 'הזנקות' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'סיום מדידה' }))
    fireEvent.click(screen.getByRole('button', { name: 'לחיצה נוספת לסיום' }))
    expect(await screen.findByRole('heading', { name: 'המדידה הסתיימה' })).toBeInTheDocument()
  })

  it('shows every finish in the timer, the newest on top', async () => {
    renderApp()
    await createTestWithRoster()
    await runTwoWaves()
    for (let bib = 1; bib <= 5; bib += 1) await pressFinish(SECOND_WAVE_START + 700_000 + bib * 1000, bib)
    const finishes = within(screen.getByRole('list', { name: 'סיומים' })).getAllByRole('listitem')
    expect(finishes.map((finish) => finish.querySelector('b')?.textContent)).toEqual(['5', '4', '3', '2', '1'])
  })

  it('filters the roster by company', async () => {
    renderApp()
    await createTestWithRoster()
    fireEvent.change(screen.getByLabelText('פלוגה'), { target: { value: 'ב' } })
    const roster = screen.getByRole('list', { name: 'רשומים' })
    expect(within(roster).getByText('אורי לוי')).toBeInTheDocument()
    expect(within(roster).queryByText('דנה כהן')).not.toBeInTheDocument()
  })

  it('ends the measurement and starts a new one only after the explanation', async () => {
    renderApp()
    await createTestWithRoster()
    await runTwoWaves()
    await pressFinish(SECOND_WAVE_START + 700_000, 1)
    fireEvent.click(await screen.findByRole('button', { name: 'סיום מדידה' }))
    fireEvent.click(screen.getByRole('button', { name: 'לחיצה נוספת לסיום' }))
    expect(await screen.findByRole('heading', { name: 'המדידה הסתיימה' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'מדידה חדשה' }))
    const explanation = screen.getByRole('dialog', { name: 'להתחיל מדידה חדשה?' })
    fireEvent.click(within(explanation).getByRole('button', { name: 'מחיקת הזמנים והתחלה מחדש' }))
    expect((await database.finishes.toArray())[0].deletedAt).toBeNull()
    fireEvent.click(within(explanation).getByRole('button', { name: 'לחיצה נוספת למחיקה' }))
    expect(await screen.findByRole('heading', { name: 'מי מזנק עכשיו?' })).toBeInTheDocument()
    expect((await database.finishes.toArray())[0].deletedAt).not.toBeNull()
  })
})
