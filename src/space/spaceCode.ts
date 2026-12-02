import { readStoredValue, writeStoredValue } from '../lib/storage'

const SPACE_CODE_STORAGE_KEY = 'kashag.spaceCode'
const MINIMUM_CODE_LENGTH = 4

export function readSpaceCode(): string | null {
  const stored = readStoredValue(SPACE_CODE_STORAGE_KEY)
  return typeof stored === 'string' && stored !== '' ? stored : null
}

export function saveSpaceCode(spaceCode: string): void {
  writeStoredValue(SPACE_CODE_STORAGE_KEY, spaceCode)
}

export function forgetSpaceCode(): void {
  writeStoredValue(SPACE_CODE_STORAGE_KEY, null)
}

// Codes are typed on phones, so letter case and surrounding spaces do not matter.
export function normalizeSpaceCode(text: string): string {
  return text.trim().toLowerCase()
}

export function describeSpaceCodeProblem(spaceCode: string): string | null {
  if (spaceCode.length < MINIMUM_CODE_LENGTH) return `הקוד צריך להיות לפחות ${MINIMUM_CODE_LENGTH} תווים`
  if (spaceCode.includes('/')) return 'הקוד לא יכול להכיל /'
  return null
}
