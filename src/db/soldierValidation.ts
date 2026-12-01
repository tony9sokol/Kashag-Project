import { ALON_RULES } from '../scoring/rules/alonRules'
import type { Gender } from './schema'

export const MARK_OPTIONS = [{ value: '', label: 'עם הפלוגה' }, ...ALON_RULES.startGroupMarks]

export const START_GROUP_MARKS = ALON_RULES.startGroupMarks.map((mark) => mark.value)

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
