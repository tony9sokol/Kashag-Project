import { act, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '../components/toast/ToastProvider'
import { database } from '../db/database'
import { closeTest, createTest } from '../db/testsRepository'
import { setSyncStatus } from '../sync/syncStatus'
import { appRoutes } from './routes'
import { SYNC_WAIT_MILLISECONDS } from './TestLayout'

function renderAt(path: string) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] })
  render(
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>,
  )
  return router
}

afterEach(() => {
  setSyncStatus('local')
  vi.useRealTimers()
})

describe('opening a test', () => {
  it('goes back to the tests list with a note when the test is not on the phone', async () => {
    const router = renderAt('/tests/no-such-test/timer')
    expect(await screen.findByText('המבחן לא נמצא, חזרה לרשימת המבחנים')).toBeInTheDocument()
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(await screen.findByRole('button', { name: 'מבחן חדש' })).toBeInTheDocument()
  })

  it('waits for the team to finish downloading before deciding the test is missing', async () => {
    setSyncStatus('syncing')
    const router = renderAt('/tests/arriving-test/timer')
    expect(await screen.findByText('טוענים את המבחן מהצוות…')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/tests/arriving-test/timer')

    await act(() =>
      database.tests.add({
        id: 'arriving-test',
        name: 'כש"ג סוף',
        kind: 'alon',
        status: 'open',
        createdAt: 1,
        timerDeviceId: null,
        timerEndedAt: null,
      }),
    )
    expect(await screen.findByRole('heading', { name: 'כש"ג סוף' })).toBeInTheDocument()
  })

  it('gives up waiting after a while without reception', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    setSyncStatus('syncing')
    const router = renderAt('/tests/never-arrives/timer')
    expect(await screen.findByText('טוענים את המבחן מהצוות…')).toBeInTheDocument()
    await act(() => vi.advanceTimersByTimeAsync(SYNC_WAIT_MILLISECONDS))
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/'))
  })
})

describe('a closed test', () => {
  it('explains why the list cannot be changed and can be opened again', async () => {
    const testId = await createTest({ name: 'כש"ג אמצע', kind: 'alon' })
    await closeTest(testId)
    renderAt(`/tests/${testId}/settings`)
    expect(await screen.findByText('המבחן סגור לעריכה')).toBeInTheDocument()
    expect(screen.queryByLabelText('קובץ רשימה')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'פתיחה מחדש' }))
    expect(await screen.findByLabelText('קובץ רשימה')).toBeInTheDocument()
    expect(screen.queryByText('המבחן סגור לעריכה')).toBeNull()
  })

  it('can be deleted from the tests list after a second tap', async () => {
    const testId = await createTest({ name: 'כש"ג ישן', kind: 'alon' })
    await database.soldiers.add({
      id: 'old-soldier',
      testId,
      bib: 1,
      name: 'דנה כהן',
      teamId: 'old-team',
      gender: 'F',
      isPraying: false,
      limitedFitnessLevel: null,
      updatedAt: 0,
    })
    await closeTest(testId)
    renderAt('/')
    fireEvent.click(await screen.findByRole('button', { name: 'אפשרויות של כש"ג ישן' }))
    fireEvent.click(screen.getByRole('button', { name: 'מחיקת המבחן' }))
    fireEvent.click(screen.getByRole('button', { name: 'למחוק לתמיד?' }))
    await vi.waitFor(() => expect(screen.queryByText('כש"ג ישן')).toBeNull())
    expect(await database.tests.get(testId)).toBeUndefined()
    expect(await database.soldiers.where('testId').equals(testId).count()).toBe(0)
  })

  it('cannot be deleted while it is open', async () => {
    await createTest({ name: 'כש"ג פתוח', kind: 'alon' })
    renderAt('/')
    fireEvent.click(await screen.findByRole('button', { name: 'אפשרויות של כש"ג פתוח' }))
    expect(screen.getByRole('button', { name: 'סגירת המבחן' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /מחיקת/ })).toBeNull()
  })

  it('can be opened again from the tests list', async () => {
    const testId = await createTest({ name: 'כש"ג פתיחה', kind: 'alon' })
    await closeTest(testId)
    renderAt('/')
    fireEvent.click(await screen.findByRole('button', { name: 'אפשרויות של כש"ג פתיחה' }))
    fireEvent.click(screen.getByRole('button', { name: 'פתיחה מחדש' }))
    expect(await screen.findByRole('heading', { name: 'מבחן פתוח' })).toBeInTheDocument()
    expect((await database.tests.get(testId))?.status).toBe('open')
  })
})
