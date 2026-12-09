import { useTestContext } from '../../app/testContext'
import { ClosedTestNotice } from './ClosedTestNotice'
import { RosterSection } from './RosterSection'

export function SettingsScreen() {
  const { testData, isReadOnly } = useTestContext()
  return (
    <section aria-label="הגדרות">
      {isReadOnly && <ClosedTestNotice testId={testData.test.id} />}
      <RosterSection testData={testData} isReadOnly={isReadOnly} />
    </section>
  )
}
