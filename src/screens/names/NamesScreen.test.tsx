import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { expect, it } from 'vitest'
import { appRoutes } from '../../app/routes'
import { ToastProvider } from '../../components/toast/ToastProvider'
import { database } from '../../db/database'
import { createTestWithTeams, registerSoldier } from '../../testing/fixtures'

it('fixes gender and praying next to a named finish, keeping the number and the finish', async () => {
  const { testId, teams } = await createTestWithTeams({ א: ['1'] })
  const id = await registerSoldier(testId, teams[0], 'דנה כהן', 1)
  await database.finishes.bulkAdd(
    [1, 2].map((bib) => ({ id: `f${bib}`, testId, bib, finishedAt: bib, deviceId: 'd', deletedAt: null })),
  )
  const router = createMemoryRouter(appRoutes, { initialEntries: [`/tests/${testId}/names`] })
  render(
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>,
  )
  fireEvent.click(await screen.findByRole('button', { name: 'דנה כהן: בן, להחליף לבת' }))
  await screen.findByRole('button', { name: 'דנה כהן: בת, להחליף לבן' })
  fireEvent.click(screen.getByRole('button', { name: 'דנה כהן: מתפלל/ת' }))
  await waitFor(async () =>
    expect(await database.soldiers.get(id)).toMatchObject({ gender: 'F', isPraying: true, bib: 1 }),
  )
  // A number with no name has nothing to fix.
  expect(screen.getAllByRole('button', { name: /מתפלל\/ת$/ })).toHaveLength(1)
  expect(await database.finishes.count()).toBe(2)
})
