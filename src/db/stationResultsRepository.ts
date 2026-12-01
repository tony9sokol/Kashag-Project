import { database } from './database'
import { getDeviceId } from './deviceId'
import type { EnteredStation, StationResult } from './schema'

export async function saveStationResult(
  testId: string,
  soldierId: string,
  station: EnteredStation,
  value: number | null,
): Promise<void> {
  const id = buildStationResultId(soldierId, station)
  if (value === null) {
    await database.stationResults.delete(id)
    return
  }
  await database.stationResults.put(buildStationResult(id, testId, soldierId, station, value))
}

export function buildStationResultId(soldierId: string, station: EnteredStation): string {
  return `${soldierId}:${station}`
}

function buildStationResult(
  id: string,
  testId: string,
  soldierId: string,
  station: EnteredStation,
  value: number,
): StationResult {
  return { id, testId, soldierId, station, value, updatedBy: getDeviceId(), updatedAt: Date.now() }
}
