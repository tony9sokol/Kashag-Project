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
  fireEvent.click(await screen.findByRole('button', { name: /^כל המספרים/ }))
  fireEvent.click(screen.getByRole('button', { name: 'דנה כהן: בן, להחליף לבת' }))
  await screen.findByRole('button', { name: 'דנה כהן: בת, להחליף לבן' })
  fireEvent.click(screen.getByRole('button', { name: 'דנה כהן: מתפלל/ת' }))
  await waitFor(async () =>
    expect(await database.soldiers.get(id)).toMatchObject({ gender: 'F', isPraying: true, bib: 1 }),
  )
  // A number with no name has nothing to fix.
  expect(screen.getAllByRole('button', { name: /מתפלל\/ת$/ })).toHaveLength(1)
  expect(await database.finishes.count()).toBe(2)
})

it('finds a name whose team did not start, and marks it', async () => {
  const { testId, teams } = await createTestWithTeams({ הראל: ['19'], א: ['1'] })
  const harel = teams.find((team) => team.company === 'הראל')!
  await registerSoldier(testId, harel, 'תומר סדיחוב', null)
  // Only א started.
  await database.startWaves.add({
    id: 'w',
    testId,
    waveNumber: 1,
    label: 'א',
    teamIds: [],
    markGroups: [],
    companies: ['א'],
    startedAt: 0,
    cancelledAt: null,
  })
  await database.finishes.add({ id: 'f1', testId, bib: 1, finishedAt: 1000, deviceId: 'd', deletedAt: null })
  const router = createMemoryRouter(appRoutes, { initialEntries: [`/tests/${testId}/names`] })
  render(
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>,
  )
  fireEvent.click(await screen.findByRole('button', { name: 'מספר 1' }))
  fireEvent.change(await screen.findByRole('textbox', { name: 'שם מלא' }), { target: { value: 'תומר' } })
  expect(await screen.findByText('תומר סדיחוב')).toBeInTheDocument()
  expect(screen.getByText(/הקבוצה לא זינקה/)).toBeInTheDocument()
})

it('sets who a named soldier started with, and back to the usual', async () => {
  const { testId, teams } = await createTestWithTeams({ א: ['1'], ג: ['2'] })
  const id = await registerSoldier(testId, teams[0], 'רועי לוי', 1)
  await database.startWaves.bulkAdd(
    (['א', 'ג'] as const).map((label, index) => ({
      id: `w${label}`,
      testId,
      waveNumber: index + 1,
      label,
      teamIds: [teams[index].id],
      markGroups: [],
      startedAt: index * 60_000,
      cancelledAt: null,
    })),
  )
  await database.finishes.add({ id: 'f1', testId, bib: 1, finishedAt: 900_000, deviceId: 'd', deletedAt: null })
  const router = createMemoryRouter(appRoutes, { initialEntries: [`/tests/${testId}/names`] })
  render(
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>,
  )
  fireEvent.click(await screen.findByRole('button', { name: /^כל המספרים/ }))
  const select = await screen.findByRole('combobox', { name: 'רועי לוי: זינק/ה עם' })
  expect(screen.getByRole('option', { name: 'כרגיל (א)' })).toBeTruthy()
  expect(screen.getByText('15:00')).toBeTruthy()
  fireEvent.change(select, { target: { value: 'wג' } })
  await waitFor(async () => expect((await database.soldiers.get(id))?.startWaveId).toBe('wג'))
  await screen.findByText('14:00')
  fireEvent.change(select, { target: { value: '' } })
  await waitFor(async () => expect((await database.soldiers.get(id))?.startWaveId).toBeNull())
})
