import { fireEvent, render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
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
  fireEvent.click(await screen.findByRole('button', { name: '+ הוספת חיילים ידנית' }))
  return testId
}

function fillSoldier(name: string, teamName: string, company?: string) {
  const form = screen.getByRole('form', { name: 'הוספת חייל' })
  fireEvent.change(within(form).getByLabelText('שם מלא'), { target: { value: name } })
  fireEvent.change(within(form).getByLabelText('צוות'), { target: { value: teamName } })
  if (company !== undefined) fireEvent.change(within(form).getByLabelText('פלוגה'), { target: { value: company } })
  return form
}

describe('ManualSoldierForm', () => {
  it('adds soldiers one after another without a file', async () => {
    const testId = await openSettingsOfNewTest()
    let form = fillSoldier('דנה כהן', '11', 'א')
    fireEvent.click(within(form).getByRole('radio', { name: 'בת' }))
    fireEvent.click(within(form).getByRole('switch', { name: 'מתפלל/ת' }))
    fireEvent.click(within(form).getByRole('button', { name: 'הוספה לרשימה' }))
    expect(await screen.findByText('דנה כהן נוסף/ה לצוות 11')).toBeInTheDocument()

    // The team and company stay for the next soldier, the name is cleared.
    expect(within(form).getByLabelText('שם מלא')).toHaveValue('')
    expect(within(form).getByLabelText('צוות')).toHaveValue('11')
    await vi.waitFor(() => expect(within(form).getByLabelText('פלוגה')).toBeDisabled())
    expect(within(form).getByLabelText('פלוגה')).toHaveValue('א')
    form = fillSoldier('אורי לוי', '11')
    fireEvent.click(within(form).getByRole('button', { name: 'הוספה לרשימה' }))
    expect(await within(form).findByText('בוחרים בן או בת')).toBeInTheDocument()
    expect(within(form).getByRole('radiogroup', { name: 'מין' }).closest('.form-field')).toHaveClass('is-invalid')
    fireEvent.click(within(form).getByRole('radio', { name: 'בן' }))
    fireEvent.click(within(form).getByRole('button', { name: 'הוספה לרשימה' }))
    expect(await screen.findByText('אורי לוי נוסף/ה לצוות 11')).toBeInTheDocument()

    const roster = screen.getByRole('list', { name: 'רשומים' })
    expect(within(roster).getByText('דנה כהן')).toBeInTheDocument()
    expect(within(roster).getByText(/מתפלל\/ת/)).toBeInTheDocument()
    const soldiers = await database.soldiers.where('testId').equals(testId).toArray()
    expect(soldiers.map((soldier) => [soldier.name, soldier.gender, soldier.isPraying]).sort()).toEqual([
      ['אורי לוי', 'M', false],
      ['דנה כהן', 'F', true],
    ])
  })

  it('saves the optional battalion and role and shows them in the list', async () => {
    const testId = await openSettingsOfNewTest()
    const form = fillSoldier('דנה כהן', '11', 'א')
    fireEvent.click(within(form).getByRole('radio', { name: 'בת' }))
    fireEvent.change(within(form).getByLabelText('גדוד (לא חובה)'), { target: { value: 'הדס' } })
    fireEvent.change(within(form).getByLabelText('סוג תפקיד (לא חובה)'), { target: { value: 'שריון+הנדסה' } })
    fireEvent.change(within(form).getByLabelText('הערות (לא חובה)'), { target: { value: 'פקטור 3' } })
    fireEvent.click(within(form).getByRole('button', { name: 'הוספה לרשימה' }))

    const roster = await screen.findByRole('list', { name: 'רשומים' })
    expect(await within(roster).findByText(/גדוד הדס · שריון\+הנדסה/)).toBeInTheDocument()
    expect(within(roster).getByText('פקטור 3')).toBeInTheDocument()
    const [soldier] = await database.soldiers.where('testId').equals(testId).toArray()
    expect(soldier).toMatchObject({ battalion: 'הדס', roleType: 'שריון+הנדסה', notes: 'פקטור 3' })
    expect(within(form).getByLabelText('הערות (לא חובה)')).toHaveValue('')
    // The battalion stays for the next soldier, the role starts empty again.
    expect(within(form).getByLabelText('גדוד (לא חובה)')).toHaveValue('הדס')
    expect(within(form).getByLabelText('סוג תפקיד (לא חובה)')).toHaveValue('')
  })

  it('asks for a company when the team is new', async () => {
    await openSettingsOfNewTest()
    const form = fillSoldier('דנה כהן', '12')
    fireEvent.click(within(form).getByRole('radio', { name: 'בת' }))
    expect(within(form).getByText('צוות חדש: בוחרים פלוגה')).toBeInTheDocument()
    fireEvent.click(within(form).getByRole('button', { name: 'הוספה לרשימה' }))
    expect(await within(form).findByRole('alert')).toHaveTextContent('צוות חדש: חסרה פלוגה')
  })

  it('removes a soldier from the list after a second tap', async () => {
    const testId = await openSettingsOfNewTest()
    const form = fillSoldier('דנה כהן', '11', 'א')
    fireEvent.click(within(form).getByRole('radio', { name: 'בת' }))
    fireEvent.click(within(form).getByRole('button', { name: 'הוספה לרשימה' }))
    fireEvent.click(await screen.findByRole('button', { name: 'הסרת דנה כהן' }))
    fireEvent.click(screen.getByRole('button', { name: 'להסיר?' }))
    await screen.findByText('אין עדיין רשימה. מעלים קובץ או מוסיפים חיילים ידנית.')
    expect(await database.soldiers.where('testId').equals(testId).count()).toBe(0)
  })

  it('marks a new team with no company instead of doing nothing', async () => {
    await openSettingsOfNewTest()
    const form = fillSoldier('נוי לוי', '99')
    fireEvent.click(within(form).getByRole('radio', { name: 'בת' }))
    fireEvent.click(within(form).getByRole('button', { name: 'הוספה לרשימה' }))
    expect(await within(form).findByText('צוות חדש: חסרה פלוגה')).toBeInTheDocument()
    expect(within(form).getByLabelText('פלוגה')).toHaveAttribute('aria-invalid', 'true')
    expect(await database.soldiers.count()).toBe(0)
  })
})
