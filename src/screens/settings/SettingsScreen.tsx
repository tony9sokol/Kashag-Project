import { useTestContext } from '../../app/testContext'
import { ClosedTestNotice } from './ClosedTestNotice'
import { RosterSection } from './RosterSection'

export function SettingsScreen() {
  const { testData, isReadOnly } = useTestContext()
  return (
    <section className="screen" aria-label="חיילים">
      {isReadOnly && <ClosedTestNotice testId={testData.test.id} />}
      <RosterSection testData={testData} isReadOnly={isReadOnly} />
    </section>
  )
}
