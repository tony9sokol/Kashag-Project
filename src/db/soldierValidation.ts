import { z } from 'zod'
import type { Gender } from './schema'
import type { SoldierInput } from './soldiersRepository'

export const MARK_OPTIONS = [
  { value: '', label: 'עם הפלוגה' },
  { value: 'כ"מ 1', label: 'כ"מ 1' },
  { value: 'מתפלל', label: 'מתפלל/ת' },
]

export const GENDER_OPTIONS: { value: Gender; label: string }[] = [
  { value: 'M', label: 'בן' },
  { value: 'F', label: 'בת' },
]

export const START_GROUP_MARKS = MARK_OPTIONS.map((option) => option.value).filter((mark) => mark !== '')

const MALE_WORDS = ['ב', 'בן', 'ז', 'זכר', 'm', 'male']
const FEMALE_WORDS = ['נ', 'בת', 'נקבה', 'f', 'female']

export const soldierFormSchema = z.object({
  name: z.string().trim().min(2, 'צריך שם מלא'),
  teamId: z.string().min(1, 'בוחרים צוות'),
  gender: z.string().refine((value) => parseGender(value) !== null, 'בוחרים בן או בת'),
  track: z.string(),
  mark: z.string().refine(isKnownMark, 'סימון לא מוכר'),
})

export type SoldierFormValues = z.infer<typeof soldierFormSchema>

export function toSoldierInput(values: SoldierFormValues, bib: number | null): SoldierInput {
  return {
    bib,
    name: values.name,
    teamId: values.teamId,
    gender: parseGender(values.gender) ?? 'M',
    track: values.track || null,
    mark: values.mark || null,
  }
}

export function parseGender(text: string): Gender | null {
  const normalized = text.trim().toLowerCase()
  if (MALE_WORDS.includes(normalized)) return 'M'
  if (FEMALE_WORDS.includes(normalized)) return 'F'
  return null
}

export function isKnownMark(mark: string): boolean {
  return MARK_OPTIONS.some((option) => option.value === mark.trim())
}
