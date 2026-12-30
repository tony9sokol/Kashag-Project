import { fireEvent, waitFor, render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { appRoutes } from '../../app/routes'
import { ToastProvider } from '../../components/toast/ToastProvider'
import { database } from '../../db/database'
import { createTest } from '../../db/testsRepository'

async function openSettingsOfNewTest() {
  const testId = await createTest({ name: 'כש"ג', kind: 'alon' })
  const router = createMemoryRouter(appRoutes, { initialEntries: [`/tests/${testId}/settings`] })
  render(
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>,
  )
  fireEvent.click(await screen.findByRole('button', { name: 'הוספת חייל' }))
  return testId
}

function fillSoldier(name: string, teamName: string, company?: string) {
  const form = screen.getByRole('form', { name: 'הוספת חייל' })
  fireEvent.change(within(form).getByLabelText('שם מלא'), { target: { value: name } })
  fireEvent.change(within(form).getByLabelText('צוות'), { target: { value: teamName } })
  if (company !== undefined) pickCompany(form, company)
  return form
}

function pickCompany(form: HTMLElement, letter: string) {
  fireEvent.click(within(within(form).getByRole('radiogroup', { name: 'פלוגה' })).getByRole('radio', { name: letter }))
}

function selectedCompany(form: HTMLElement): string | null {
  const group = within(form).getByRole('radiogroup', { name: 'פלוגה' })
  return within(group).queryByRole('radio', { checked: true })?.textContent ?? null
}

describe('ManualSoldierForm', () => {
  it('adds soldiers one after another without a file', async () => {
    const testId = await openSettingsOfNewTest()
    let form = fillSoldier('דנה כהן', '11', 'א')
    fireEvent.click(within(form).getByRole('radio', { name: 'בת' }))
    fireEvent.click(within(form).getByRole('switch', { name: 'מתפלל/ת' }))
    fireEvent.click(within(form).getByRole('button', { name: 'הוספה לרשימה' }))
    // The form stays open for the next soldier and says the last one was saved.
    expect(await within(form).findByRole('status')).toHaveTextContent('✓ דנה כהן נוסף/ה')

    // The team and company stay for the next soldier, the name is cleared.
    expect(within(form).getByLabelText('שם מלא')).toHaveValue('')
    expect(within(form).getByLabelText('צוות')).toHaveValue('11')
    expect(selectedCompany(form)).toBe('א')
    form = fillSoldier('אורי לוי', '11')
    fireEvent.click(within(form).getByRole('button', { name: 'הוספה לרשימה' }))
    expect(await within(form).findByText('בוחרים בן או בת')).toBeInTheDocument()
    expect(within(form).getByRole('radiogroup', { name: 'מין' }).closest('.form-field')).toHaveClass('is-invalid')
    fireEvent.click(within(form).getByRole('radio', { name: 'בן' }))
    fireEvent.click(within(form).getByRole('button', { name: 'הוספה לרשימה' }))
    expect(await within(form).findByText('✓ אורי לוי נוסף/ה')).toBeInTheDocument()
    expect(within(form).getByRole('status')).toHaveTextContent('2 נוספו עכשיו')
    expect(screen.getByRole('button', { name: 'סיימתי להוסיף' })).toBeInTheDocument()

    const roster = screen.getByRole('list', { name: 'רשומים' })
    expect(within(roster).getByText('דנה כהן')).toBeInTheDocument()
    expect(within(roster).getByText(/מתפלל\/ת/)).toBeInTheDocument()
    const soldiers = await database.soldiers.where('testId').equals(testId).toArray()
    expect(soldiers.map((soldier) => [soldier.name, soldier.gender, soldier.isPraying]).sort()).toEqual([
      ['אורי לוי', 'M', false],
      ['דנה כהן', 'F', true],
    ])
  })

  it('saves the optional battalion and test level and shows them in the list', async () => {
    const testId = await openSettingsOfNewTest()
    const form = fillSoldier('דנה כהן', '11', 'א')
    fireEvent.click(within(form).getByRole('radio', { name: 'בת' }))
    fireEvent.change(within(form).getByLabelText('גדוד (לא חובה)'), { target: { value: 'הדס' } })
    fireEvent.change(within(form).getByLabelText('רמת מבחן (לא חובה)'), { target: { value: '2' } })
    fireEvent.change(within(form).getByLabelText('הערות (לא חובה)'), { target: { value: 'פקטור 3' } })
    fireEvent.click(within(form).getByRole('button', { name: 'הוספה לרשימה' }))

    const roster = await screen.findByRole('list', { name: 'רשומים' })
    expect(await within(roster).findByText(/גדוד הדס/)).toBeInTheDocument()
    expect(within(roster).getByText(/רמה 2/)).toBeInTheDocument()
    expect(within(roster).getByText('פקטור 3')).toBeInTheDocument()
    const [soldier] = await database.soldiers.where('testId').equals(testId).toArray()
    expect(soldier).toMatchObject({ battalion: 'הדס', testLevel: 2, notes: 'פקטור 3' })
    expect(within(form).getByLabelText('הערות (לא חובה)')).toHaveValue('')
    // The battalion stays for the next soldier, the level starts empty again.
    expect(within(form).getByLabelText('גדוד (לא חובה)')).toHaveValue('הדס')
    expect(within(form).getByLabelText('רמת מבחן (לא חובה)')).toHaveValue('')
  })

  it('offers women levels 1 and 2 and men 1 to 3', async () => {
    await openSettingsOfNewTest()
    const form = fillSoldier('נוי טל', '11', 'א')
    const levels = () =>
      within(within(form).getByLabelText('רמת מבחן (לא חובה)'))
        .getAllByRole('option')
        .map((option) => option.textContent)
    fireEvent.click(within(form).getByRole('radio', { name: 'בת' }))
    expect(levels()).toEqual(['ללא (מטה)', 'רמה 1', 'רמה 2'])
    fireEvent.click(within(form).getByRole('radio', { name: 'בן' }))
    expect(levels()).toEqual(['ללא (מטה)', 'רמה 1', 'רמה 2', 'רמה 3'])
  })

  it('lets the battalion settle the role: אלון and ארז are staff, גפן מובחר ב׳', async () => {
    const testId = await openSettingsOfNewTest()
    const form = fillSoldier('אורי לוי', '11', 'א')
    fireEvent.click(within(form).getByRole('radio', { name: 'בן' }))
    fireEvent.change(within(form).getByLabelText('רמת מבחן (לא חובה)'), { target: { value: '2' } })
    fireEvent.change(within(form).getByLabelText('גדוד (לא חובה)'), { target: { value: 'אלון' } })
    const role = within(form).getByLabelText('רמת מבחן (לא חובה)')
    expect(role).toBeDisabled()
    expect(role).toHaveDisplayValue('מטה, לפי הגדוד')
    fireEvent.change(within(form).getByLabelText('גדוד (לא חובה)'), { target: { value: 'גפן' } })
    expect(within(form).getByLabelText('רמת מבחן (לא חובה)')).toHaveDisplayValue('מובחר ב׳, לפי הגדוד')
    fireEvent.change(within(form).getByLabelText('גדוד (לא חובה)'), { target: { value: 'ארז' } })
    fireEvent.click(within(form).getByRole('button', { name: 'הוספה לרשימה' }))

    await within(form).findByRole('status')
    const [soldier] = await database.soldiers.where('testId').equals(testId).toArray()
    expect(soldier).toMatchObject({ battalion: 'ארז', testLevel: null })
  })

  it('suggests the company of a known team number, and lets it be changed', async () => {
    const testId = await openSettingsOfNewTest()
    let form = fillSoldier('דנה כהן', '3', 'א')
    fireEvent.click(within(form).getByRole('radio', { name: 'בת' }))
    fireEvent.click(within(form).getByRole('button', { name: 'הוספה לרשימה' }))
    await within(form).findByRole('status')

    form = screen.getByRole('form', { name: 'הוספת חייל' })
    fireEvent.change(within(form).getByLabelText('שם מלא'), { target: { value: 'אורי לוי' } })
    fireEvent.change(within(form).getByLabelText('צוות'), { target: { value: '3' } })
    expect(selectedCompany(form)).toBe('א')
    // In another battalion, team 3 is in company ב.
    pickCompany(form, 'ב')
    expect(within(form).getByText('צוות חדש: 3, פלוגה ב')).toBeInTheDocument()
    fireEvent.click(within(form).getByRole('radio', { name: 'בן' }))
    fireEvent.click(within(form).getByRole('button', { name: 'הוספה לרשימה' }))
    await within(form).findByText('✓ אורי לוי נוסף/ה')
    const teams = await database.teams.where('testId').equals(testId).toArray()
    expect(teams.map((team) => `${team.company}/${team.name}`).sort()).toEqual(['א/3', 'ב/3'])
  })

  it('removes a soldier from the list after a second tap', async () => {
    const testId = await openSettingsOfNewTest()
    const form = fillSoldier('דנה כהן', '11', 'א')
    fireEvent.click(within(form).getByRole('radio', { name: 'בת' }))
    fireEvent.click(within(form).getByRole('button', { name: 'הוספה לרשימה' }))
    const roster = await screen.findByRole('list', { name: 'רשומים' })
    fireEvent.click(within(roster).getByRole('button', { name: /דנה כהן/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'הסרת דנה כהן' }))
    fireEvent.click(screen.getByRole('button', { name: 'להסיר?' }))
    await screen.findByText('אין עדיין רשימה.')
    expect(await database.soldiers.where('testId').equals(testId).count()).toBe(0)
  })

  it('marks a new team with no company instead of doing nothing', async () => {
    await openSettingsOfNewTest()
    const form = fillSoldier('נוי לוי', '99')
    fireEvent.click(within(form).getByRole('radio', { name: 'בת' }))
    fireEvent.click(within(form).getByRole('button', { name: 'הוספה לרשימה' }))
    expect(await within(form).findByText('חסרה פלוגה')).toBeInTheDocument()
    expect(within(form).getByRole('radiogroup', { name: 'פלוגה' })).toHaveAttribute('aria-invalid', 'true')
    expect(await database.soldiers.count()).toBe(0)
  })

  it('fills the battalion of a known team number', async () => {
    const testId = await openSettingsOfNewTest()
    await database.teams.add({ id: 'from-file', testId, name: '3', company: 'א', battalion: 'רימון' })
    const form = fillSoldier('דנה כהן', '3')
    await waitFor(() => expect(selectedCompany(form)).toBe('א'))
    expect(within(form).getByLabelText('גדוד (לא חובה)')).toHaveValue('רימון')
    fireEvent.click(within(form).getByRole('radio', { name: 'בת' }))
    fireEvent.click(within(form).getByRole('button', { name: 'הוספה לרשימה' }))
    await within(form).findByRole('status')
    expect(await database.teams.count()).toBe(1)
    expect((await database.soldiers.toArray())[0]).toMatchObject({ teamId: 'from-file', battalion: 'רימון' })
  })

  it('offers only the companies א to ו, and keeps a full name from an older list', async () => {
    const testId = await openSettingsOfNewTest()
    await database.teams.add({ id: 'dotan', testId, name: '13', company: 'דותן', battalion: null })
    const form = fillSoldier('עומר שחר', '13', 'ד')
    const group = within(form).getByRole('radiogroup', { name: 'פלוגה' })
    expect(
      within(group)
        .getAllByRole('radio')
        .map((radio) => radio.textContent),
    ).toEqual(['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'אחר'])
    fireEvent.click(within(form).getByRole('radio', { name: 'בן' }))
    fireEvent.click(within(form).getByRole('button', { name: 'הוספה לרשימה' }))
    await within(form).findByRole('status')
    expect(await database.teams.count()).toBe(1)
    expect((await database.soldiers.toArray())[0]).toMatchObject({ teamId: 'dotan' })
  })

  it('takes another company by name under אחר', async () => {
    const testId = await openSettingsOfNewTest()
    const form = fillSoldier('סאני ויינשטיין', '1', 'אחר')
    fireEvent.change(within(form).getByLabelText('שם הפלוגה'), { target: { value: 'מפקצים' } })
    fireEvent.click(within(form).getByRole('radio', { name: 'בת' }))
    fireEvent.click(within(form).getByRole('button', { name: 'הוספה לרשימה' }))
    await within(form).findByRole('status')
    const teams = await database.teams.where('testId').equals(testId).toArray()
    expect(teams.map((team) => team.company)).toEqual(['מפקצים'])
  })
})
