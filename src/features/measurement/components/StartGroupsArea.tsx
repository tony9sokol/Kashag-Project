import type { Measurement } from '../measurement'
import type { MeasurementActions } from '../useMeasurement'
import { GroupPicker } from './GroupPicker'

interface StartGroupsAreaProps {
  groupNames: string[]
  measurement: Measurement
  actions: MeasurementActions
}

export function StartGroupsArea({ groupNames, measurement, actions }: StartGroupsAreaProps) {
  if (groupNames.length === 0) {
    return <div className="card empty-message">אין קבוצות עדיין. הוסיפו קבוצות ב"עריכת קבוצות".</div>
  }
  return (
    <GroupPicker
      groupNames={groupNames}
      measurement={measurement}
      requestCountdown={actions.requestCountdown}
      cancelGroupStart={actions.cancelGroupStart}
    />
  )
}
