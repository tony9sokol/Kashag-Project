import { useTestContext } from '../../app/testContext'
import { RosterSection } from './RosterSection'

export function SettingsScreen() {
  const { testData, isReadOnly } = useTestContext()
  return (
    <section aria-label="הגדרות">
      <RosterSection testData={testData} isReadOnly={isReadOnly} />
    </section>
  )
}
