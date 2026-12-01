import type { Gender } from './schema'

export const MARK_OPTIONS = [
  { value: '', label: 'עם הפלוגה' },
  { value: 'כ"מ 1', label: 'כ"מ 1' },
  { value: 'מתפלל', label: 'מתפלל/ת' },
]

export const START_GROUP_MARKS = MARK_OPTIONS.map((option) => option.value).filter((mark) => mark !== '')

const MALE_WORDS = ['ב', 'בן', 'ז', 'זכר', 'm', 'male']
const FEMALE_WORDS = ['נ', 'בת', 'נקבה', 'f', 'female']

export function parseGender(text: string): Gender | null {
  const normalized = text.trim().toLowerCase()
  if (MALE_WORDS.includes(normalized)) return 'M'
  if (FEMALE_WORDS.includes(normalized)) return 'F'
  return null
}

export function isKnownMark(mark: string): boolean {
  return MARK_OPTIONS.some((option) => option.value === mark.trim())
}
