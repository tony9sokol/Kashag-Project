import { createEmptyMeasurement, type Measurement } from './measurement'
import { getGroupsWaitingToStart, isRunning } from './measurementSelectors'

export type MeasurementAction =
  | { type: 'countdownRequested'; groupNames: string[]; startTime: number }
  | { type: 'countdownCancelled' }
  | { type: 'countdownCompleted' }
  | { type: 'groupStartCancelled'; groupName: string }
  | { type: 'finishRecorded'; finishTime: number }
  | { type: 'lastFinishRemoved' }
  | { type: 'measurementEnded' }
  | { type: 'measurementCleared' }

export function measurementReducer(measurement: Measurement, action: MeasurementAction): Measurement {
  switch (action.type) {
    case 'countdownRequested':
      return requestCountdown(measurement, action.groupNames, action.startTime)
    case 'countdownCancelled':
      return { ...measurement, countdown: null }
    case 'countdownCompleted':
      return completeCountdown(measurement)
    case 'groupStartCancelled':
      return cancelGroupStart(measurement, action.groupName)
    case 'finishRecorded':
      return recordFinish(measurement, action.finishTime)
    case 'lastFinishRemoved':
      return { ...measurement, finishTimes: measurement.finishTimes.slice(0, -1) }
    case 'measurementEnded':
      return { ...measurement, hasEnded: true, countdown: null }
    case 'measurementCleared':
      return createEmptyMeasurement()
  }
}

function requestCountdown(measurement: Measurement, groupNames: string[], startTime: number): Measurement {
  if (measurement.hasEnded || measurement.countdown) return measurement
  const groupsToStart = getGroupsWaitingToStart(measurement, groupNames)
  if (groupsToStart.length === 0) return measurement
  return { ...measurement, countdown: { startTime, groupNames: groupsToStart } }
}

function completeCountdown(measurement: Measurement): Measurement {
  const { countdown } = measurement
  if (!countdown || measurement.hasEnded) return { ...measurement, countdown: null }
  const groupsToStart = getGroupsWaitingToStart(measurement, countdown.groupNames)
  const newStartTimes = Object.fromEntries(groupsToStart.map((groupName) => [groupName, countdown.startTime]))
  return {
    ...measurement,
    countdown: null,
    groupStartTimes: { ...measurement.groupStartTimes, ...newStartTimes },
  }
}

function cancelGroupStart(measurement: Measurement, groupName: string): Measurement {
  if (measurement.hasEnded) return measurement
  const remainingStartTimes = Object.fromEntries(
    Object.entries(measurement.groupStartTimes).filter(([startedGroupName]) => startedGroupName !== groupName),
  )
  return { ...measurement, groupStartTimes: remainingStartTimes }
}

function recordFinish(measurement: Measurement, finishTime: number): Measurement {
  if (!isRunning(measurement)) return measurement
  return { ...measurement, finishTimes: [...measurement.finishTimes, finishTime] }
}
