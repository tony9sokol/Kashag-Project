import { Outlet, useParams } from 'react-router'
import { useTestData } from '../db/hooks'
import type { TestData } from '../db/schema'
import { MissingTest } from './MissingTest'
import type { TestContext } from './testContext'
import { TestHeader } from './TestHeader'
import { TestNavigation } from './TestNavigation'

export function TestLayout() {
  const { testId = '' } = useParams()
  const testData = useTestData(testId)

  if (testData === undefined) return <main className="app" aria-busy="true" />
  if (testData === null) return <MissingTest />
  return (
    <main className="app with-navigation">
      <TestHeader test={testData.test} />
      <Outlet context={buildTestContext(testData)} />
      <TestNavigation />
    </main>
  )
}

function buildTestContext(testData: TestData): TestContext {
  return { testData, isReadOnly: testData.test.status === 'closed' }
}
