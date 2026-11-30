import { COUNTDOWN_SECONDS, type Measurement } from '../measurement'
import { hasStarted } from '../measurementSelectors'
import type { MeasurementActions } from '../useMeasurement'
import { CountdownPanel } from './CountdownPanel'
import { StartGroupsArea } from './StartGroupsArea'

interface StartSectionProps {
  groupNames: string[]
  measurement: Measurement
  actions: MeasurementActions
  onEditGroups: () => void
}

export function StartSection({ groupNames, measurement, actions, onEditGroups }: StartSectionProps) {
  const canEditGroups = !hasStarted(measurement) && !measurement.countdown

  return (
    <section aria-label="הזנקות">
      <div className="section-header">
        <p className="section-hint">{describeStartHint(measurement)}</p>
        {canEditGroups && (
          <button type="button" className="link-button" onClick={onEditGroups}>
            עריכת קבוצות
          </button>
        )}
      </div>
      {measurement.countdown ? (
        <CountdownPanel
          countdown={measurement.countdown}
          onComplete={actions.completeCountdown}
          onCancel={actions.cancelCountdown}
        />
      ) : (
        <StartGroupsArea groupNames={groupNames} measurement={measurement} actions={actions} />
      )}
    </section>
  )
}

function describeStartHint(measurement: Measurement): string {
  if (measurement.countdown) return 'ספירה לאחור להזנקה'
  if (hasStarted(measurement)) return 'הזנקות'
  return `בוחרים קבוצה, לוחצים, ויש ${COUNTDOWN_SECONDS} שניות ספירה לאחור`
}
