import type { Measurement } from './measurement'

export function getStartedGroupCount(measurement: Measurement): number {
  return Object.keys(measurement.groupStartTimes).length
}

export function hasStarted(measurement: Measurement): boolean {
  return getStartedGroupCount(measurement) > 0
}

export function isRunning(measurement: Measurement): boolean {
  return hasStarted(measurement) && !measurement.hasEnded
}

export function isGroupStarted(measurement: Measurement, groupName: string): boolean {
  return groupName in measurement.groupStartTimes
}

export function getFirstStartTime(measurement: Measurement): number | null {
  const startTimes = Object.values(measurement.groupStartTimes)
  return startTimes.length > 0 ? Math.min(...startTimes) : null
}

export function getGroupsWaitingToStart(measurement: Measurement, groupNames: string[]): string[] {
  return groupNames.filter((groupName) => !isGroupStarted(measurement, groupName))
}

export function getGroupStartsInOrder(measurement: Measurement): Array<[string, number]> {
  return Object.entries(measurement.groupStartTimes).sort(
    ([firstName, firstTime], [secondName, secondTime]) =>
      firstTime - secondTime || firstName.localeCompare(secondName),
  )
}
