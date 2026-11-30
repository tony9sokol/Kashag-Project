import { useMemo } from 'react'
import { usePersistentReducer } from '../../shared/usePersistentReducer'
import { COUNTDOWN_SECONDS, createEmptyMeasurement } from './measurement'
import { measurementReducer } from './measurementReducer'
import { MEASUREMENT_STORAGE_KEY, parseStoredMeasurement } from './measurementStorage'

const MILLISECONDS_PER_SECOND = 1000

export function useMeasurement() {
  const [measurement, dispatch] = usePersistentReducer({
    storageKey: MEASUREMENT_STORAGE_KEY,
    reducer: measurementReducer,
    parseStoredState: parseStoredMeasurement,
    createInitialState: createEmptyMeasurement,
  })

  const actions = useMemo(
    () => ({
      requestCountdown: (groupNames: string[]) =>
        dispatch({ type: 'countdownRequested', groupNames, startTime: calculateCountdownStartTime() }),
      cancelCountdown: () => dispatch({ type: 'countdownCancelled' }),
      completeCountdown: () => dispatch({ type: 'countdownCompleted' }),
      cancelGroupStart: (groupName: string) => dispatch({ type: 'groupStartCancelled', groupName }),
      recordFinish: () => dispatch({ type: 'finishRecorded', finishTime: Date.now() }),
      removeLastFinish: () => dispatch({ type: 'lastFinishRemoved' }),
      endMeasurement: () => dispatch({ type: 'measurementEnded' }),
      clearMeasurement: () => dispatch({ type: 'measurementCleared' }),
    }),
    [dispatch],
  )

  return { measurement, ...actions }
}

export type MeasurementActions = Omit<ReturnType<typeof useMeasurement>, 'measurement'>

function calculateCountdownStartTime(): number {
  return Date.now() + COUNTDOWN_SECONDS * MILLISECONDS_PER_SECOND
}
