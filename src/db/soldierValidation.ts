import { ALON_RULES } from '../scoring/rules/alonRules'
import {
  BATTALIONS,
  ROLE_TYPES,
  STAFF_BATTALIONS,
  type Battalion,
  type Gender,
  type LimitedFitnessLevel,
  type RoleType,
  type Soldier,
} from './schema'

export const START_GROUP_IDS = ALON_RULES.startGroups.map((group) => group.id)

const MALE_WORDS = ['ב', 'בן', 'ז', 'זכר', 'm', 'male']
const FEMALE_WORDS = ['נ', 'בת', 'נקבה', 'f', 'female']
const PRAYING_WORDS = ['כן', 'v', 'x', '✓', '✔', '1', 'מתפלל', 'מתפללת', 'מתפלל/ת', 'true', 'yes']
const NOT_PRAYING_WORDS = ['', 'לא', '0', 'false', 'no']
const LIMITED_FITNESS_TEXTS: Record<string, LimitedFitnessLevel> = { '1': 1, '2': 2, 'כ"מ 1': 1, 'כ"מ 2': 2 }
const PRAYING_LABEL = 'מתפלל/ת'

export function parseGender(text: string): Gender | null {
  const normalized = normalizeText(text)
  if (MALE_WORDS.includes(normalized)) return 'M'
  if (FEMALE_WORDS.includes(normalized)) return 'F'
  return null
}

export function isKnownPrayingText(text: string): boolean {
  const normalized = normalizeText(text)
  return PRAYING_WORDS.includes(normalized) || NOT_PRAYING_WORDS.includes(normalized)
}

export function parsePraying(text: string): boolean {
  return PRAYING_WORDS.includes(normalizeText(text))
}

export function isKnownLimitedFitnessText(text: string): boolean {
  const normalized = normalizeText(text)
  return normalized === '' || normalized in LIMITED_FITNESS_TEXTS
}

export function parseLimitedFitnessLevel(text: string): LimitedFitnessLevel | null {
  return LIMITED_FITNESS_TEXTS[normalizeText(text)] ?? null
}

export function describeSoldierMarks(soldier: Soldier): string[] {
  const marks = soldier.isPraying ? [PRAYING_LABEL] : []
  return soldier.limitedFitnessLevel === null ? marks : [...marks, `כ"מ ${soldier.limitedFitnessLevel}`]
}

// The optional details entered by hand, for showing next to a soldier's name.
export function describeSoldierDetails(soldier: Soldier): string[] {
  return [soldier.battalion ? `גדוד ${soldier.battalion}` : null, soldier.roleType ?? null].filter(
    (detail): detail is string => detail !== null,
  )
}

function normalizeText(text: string): string {
  return text.trim().toLowerCase().replace(/״/g, '"').replace(/\s+/g, ' ')
}

// Roles as people write them in a file: חיר, שריון, הנדסה, עוקץ and so on.
const ROLE_WORDS: Array<[RoleType, string[]]> = [
  ['חי"ר', ['חי"ר', 'חיר', "חי'ר"]],
  ['מיוחדות', ['מיוחדות', 'מיוחד']],
  ['שריון+הנדסה', ['שריון+הנדסה', 'שריון', 'הנדסה', 'שריון והנדסה', 'שריון/הנדסה']],
  ['יהלום/עוקץ', ['יהלום/עוקץ', 'יהלום', 'עוקץ', 'יהלום ועוקץ', 'יהל"ם']],
]

export function parseRoleType(text: string): RoleType | null | 'unknown' {
  const normalized = normalizeText(text)
  if (normalized === '' || normalized === 'מטה') return null
  return ROLE_WORDS.find(([, words]) => words.includes(normalized))?.[0] ?? 'unknown'
}

// The battalion can settle the role: אלון and ארז are all staff (מטה) and גפן all מובחר ב׳, so
// there is no role to choose there.
export function battalionRoleNote(battalion: Battalion | null | undefined): string | null {
  if (battalion === 'גפן') return 'מובחר ב׳'
  if (battalion && STAFF_BATTALIONS.includes(battalion)) return 'מטה'
  return null
}

export function roleTypesOf(battalion: Battalion | null | undefined): readonly RoleType[] {
  return battalionRoleNote(battalion) ? [] : ROLE_TYPES
}

// The role a soldier keeps in this battalion: none where the battalion settles it.
export function allowedRoleType(battalion: Battalion | null | undefined, roleType: RoleType | null | undefined) {
  return roleType && roleTypesOf(battalion).includes(roleType) ? roleType : null
}

export function parseBattalion(text: string): Battalion | null | 'unknown' {
  const normalized = normalizeText(text)
  if (normalized === '') return null
  return BATTALIONS.find((battalion) => normalized === battalion || normalized === `גדוד ${battalion}`) ?? 'unknown'
}
