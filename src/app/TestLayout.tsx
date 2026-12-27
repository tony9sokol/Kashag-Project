import { useEffect, useState } from 'react'
import { Outlet, useParams } from 'react-router'
import { useTestData } from '../db/hooks'
import type { TestData } from '../db/schema'
import { countUnnamedFinishes } from '../screens/testProgress'
import { useSyncStatus } from '../sync/syncStatus'
import { LoadingScreen } from './LoadingScreen'
import { MissingTestRedirect } from './MissingTestRedirect'
import type { TestContext } from './testContext'
import { TestHeader } from './TestHeader'
import { TestNavigation } from './TestNavigation'

// Without reception the team may never finish downloading, so after this long a test that
// is still not on the phone counts as missing.
export const SYNC_WAIT_MILLISECONDS = 8000

export function TestLayout() {
  const { testId = '' } = useParams()
  const testData = useTestData(testId)
  const isWaitingForTeam = useIsWaitingForTeam()

  if (testData === undefined) return <LoadingScreen />
  if (testData === null) {
    // Right after logging in, a test opened from a link or the last screen may still be on
    // its way from the server.
    if (isWaitingForTeam) return <LoadingScreen message="טוענים את המבחן מהצוות…" />
    return <MissingTestRedirect />
  }
  return (
    <main className="app with-navigation">
      <TestHeader testData={testData} />
      <Outlet context={buildTestContext(testData)} />
      <TestNavigation unnamedCount={countUnnamedFinishes(testData)} />
    </main>
  )
}

function useIsWaitingForTeam(): boolean {
  const syncStatus = useSyncStatus()
  const [hasWaitedLongEnough, setHasWaitedLongEnough] = useState(false)
  useEffect(() => {
    const timeout = window.setTimeout(() => setHasWaitedLongEnough(true), SYNC_WAIT_MILLISECONDS)
    return () => window.clearTimeout(timeout)
  }, [])
  return syncStatus === 'syncing' && !hasWaitedLongEnough
}

function buildTestContext(testData: TestData): TestContext {
  return { testData, isReadOnly: testData.test.status === 'closed' }
}
