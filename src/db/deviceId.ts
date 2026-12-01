import { readStoredValue, writeStoredValue } from '../lib/storage'
import { createId } from './database'

const DEVICE_ID_STORAGE_KEY = 'runTimer.deviceId'

export function getDeviceId(): string {
  const storedDeviceId = readStoredValue(DEVICE_ID_STORAGE_KEY)
  if (typeof storedDeviceId === 'string') return storedDeviceId
  const newDeviceId = createId()
  writeStoredValue(DEVICE_ID_STORAGE_KEY, newDeviceId)
  return newDeviceId
}
