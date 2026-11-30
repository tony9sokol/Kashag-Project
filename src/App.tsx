import { useState } from 'react'
import { ExportButton } from './features/export/components/ExportButton'
import { GroupEditor } from './features/groups/components/GroupEditor'
import { getGroupNames } from './features/groups/group'
import { useGroupList } from './features/groups/useGroupList'
import { FinishButton } from './features/measurement/components/FinishButton'
import { FinishList } from './features/measurement/components/FinishList'
import { MeasurementControls } from './features/measurement/components/MeasurementControls'
import { MeasurementSummary } from './features/measurement/components/MeasurementSummary'
import { StartSection } from './features/measurement/components/StartSection'
import { isRunning } from './features/measurement/measurementSelectors'
import { useMeasurement } from './features/measurement/useMeasurement'
import { useScreenWakeLock } from './shared/useScreenWakeLock'

export function App() {
  const { groups, ...groupActions } = useGroupList()
  const { measurement, ...measurementActions } = useMeasurement()
  const [isEditingGroups, setIsEditingGroups] = useState(false)
  useScreenWakeLock(isRunning(measurement))

  if (isEditingGroups) {
    return (
      <main className="app">
        <h1>עריכת קבוצות</h1>
        <GroupEditor groups={groups} actions={groupActions} onClose={() => setIsEditingGroups(false)} />
      </main>
    )
  }
  return (
    <main className="app">
      <h1>טיימר ריצה</h1>
      {measurement.hasEnded ? (
        <MeasurementSummary measurement={measurement} />
      ) : (
        <>
          <StartSection
            groupNames={getGroupNames(groups)}
            measurement={measurement}
            actions={measurementActions}
            onEditGroups={() => setIsEditingGroups(true)}
          />
          <FinishButton
            isEnabled={isRunning(measurement)}
            nextFinishNumber={measurement.finishTimes.length + 1}
            onFinish={measurementActions.recordFinish}
          />
        </>
      )}
      <MeasurementControls measurement={measurement} actions={measurementActions} />
      <FinishList measurement={measurement} />
      <ExportButton measurement={measurement} />
    </main>
  )
}
