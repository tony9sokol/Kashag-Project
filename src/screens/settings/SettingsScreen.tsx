import { useTestContext } from '../../app/testContext'
import { MinimumRunTimeForm } from './MinimumRunTimeForm'
import { RosterSection } from './RosterSection'

export function SettingsScreen() {
  const { testData, isReadOnly } = useTestContext()
  return (
    <section aria-label="הגדרות">
      <MinimumRunTimeForm test={testData.test} isReadOnly={isReadOnly} />
      <RosterSection testData={testData} isReadOnly={isReadOnly} />
    </section>
  )
}
