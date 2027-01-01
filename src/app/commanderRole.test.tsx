import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { ToastProvider } from '../components/toast/ToastProvider'
import { database } from '../db/database'
import { closeTest } from '../db/testsRepository'
import { RoleContext } from '../space/roleContext'
import { createTestWithTeams, registerSoldier } from '../testing/fixtures'
import { commanderRoutes } from './routes'

function renderAsCommander(path: string) {
  const router = createMemoryRouter(commanderRoutes, { initialEntries: [path] })
  render(
    <RoleContext value="commander">
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </RoleContext>,
  )
  return router
}

describe('a commander', () => {
  it.each(['', '/timer', '/results', '/settings'])('is sent from %s to the names screen', async (path) => {
    const { testId } = await createTestWithTeams({ א: ['1'] })
    const router = renderAsCommander(`/tests/${testId}${path}`)
    await waitFor(() => expect(router.state.location.pathname).toBe(`/tests/${testId}/names`))
    const navigation = await screen.findByRole('navigation')
    expect(
      within(navigation)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['שמות', 'כוח', 'ציונים'])
  })

  it('sees the tests but cannot create, close, reopen or delete one', async () => {
    const { testId } = await createTestWithTeams({ א: ['1'] })
    await closeTest(testId)
    renderAsCommander('/')
    expect(await screen.findByText('מבחנים סגורים')).toBeInTheDocument()
    expect(screen.queryByLabelText('מבחן חדש')).toBeNull()
    expect(screen.queryAllByRole('button')).toHaveLength(0)
  })

  it('enters push-ups on the strength screen, and cannot reopen a closed test there', async () => {
    const { testId, teams } = await createTestWithTeams({ א: ['1'] })
    const id = await registerSoldier(testId, teams[0], 'דנה כהן', null)
    renderAsCommander(`/tests/${testId}/strength`)
    const input = await screen.findByLabelText('שכיבות סמיכה של דנה כהן')
    fireEvent.change(input, { target: { value: '25' } })
    fireEvent.blur(input)
    await waitFor(async () => expect((await database.soldiers.get(id))?.pushUps).toBe(25))
    await closeTest(testId)
    expect(await screen.findByText('המבחן סגור לעריכה')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'פתיחה מחדש' })).toBeNull()
  })

  it('finds a score by name in any company, and sees no list before typing', async () => {
    const { testId, teams } = await createTestWithTeams({ א: ['1'], ב: ['5'] })
    await registerSoldier(testId, teams[0], 'דנה כהן', null)
    await registerSoldier(testId, teams[1], 'עומר לוי', null)
    renderAsCommander(`/tests/${testId}/scores`)
    const search = await screen.findByRole('searchbox')
    expect(screen.queryByText('עומר לוי')).toBeNull()
    fireEvent.change(search, { target: { value: 'לוי עומר' } })
    expect(await screen.findByText('עומר לוי')).toBeInTheDocument()
    expect(screen.getByText('פלוגה ב · צוות 5')).toBeInTheDocument()
    expect(screen.queryByText('דנה כהן')).toBeNull()
  })
})
