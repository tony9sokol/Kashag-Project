import { useTestContext } from '../../app/testContext'
import { ClosedTestNotice } from './ClosedTestNotice'
import { RosterSection } from './RosterSection'
import { TestStageCard } from './TestStageCard'

export function SettingsScreen() {
  const { testData, isReadOnly } = useTestContext()
  return (
    <section aria-label="הגדרות">
      {isReadOnly && <ClosedTestNotice testId={testData.test.id} />}
      <TestStageCard test={testData.test} isReadOnly={isReadOnly} />
      <RosterSection testData={testData} isReadOnly={isReadOnly} />
    </section>
  )
}
