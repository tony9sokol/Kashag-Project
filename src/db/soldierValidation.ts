import { ALON_RULES } from '../scoring/rules/alonRules'
import {
  BATTALIONS,
  ROLE_TYPES,
  STAFF_BATTALIONS,
  TEST_LEVELS,
  type Battalion,
  type Gender,
  type LimitedFitnessLevel,
  type RoleType,
  type Soldier,
  type TestLevel,
} from './schema'

export const START_GROUP_IDS = ALON_RULES.startGroups.map((group) => group.id)

const MALE_WORDS = ['ב', 'בן', 'ז', 'זכר', 'm', 'male']
const FEMALE_WORDS = ['נ', 'בת', 'נקבה', 'f', 'female']
const PRAYING_WORDS = ['כן', 'v', 'x', '✓', '✔', '1', 'מתפלל', 'מתפללת', 'מתפלל/ת', 'true', 'yes']
const NOT_PRAYING_WORDS = ['', 'לא', '0', 'false', 'no']
const LIMITED_FITNESS_TEXTS: Record<string, LimitedFitnessLevel> = {
  '0': 0,
  '1': 1,
  '2': 2,
  '3': 3,
  'כ"מ 0': 0,
  'כ"מ 1': 1,
  'כ"מ 2': 2,
  'כ"מ 3': 3,
}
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

// "1+0" and "2+0": the כ"מ level, and exempt from push-ups (1+0 only walks, 2+0 does nothing).
function splitLimitedFitnessText(text: string): { level: string; isPushUpsExempt: boolean } {
  const normalized = normalizeText(text).replace(/\s*\+\s*/g, '+')
  return normalized.endsWith('+0')
    ? { level: normalized.slice(0, -2), isPushUpsExempt: true }
    : { level: normalized, isPushUpsExempt: false }
}

export function isKnownLimitedFitnessText(text: string): boolean {
  const { level, isPushUpsExempt } = splitLimitedFitnessText(text)
  if (level === '') return !isPushUpsExempt
  const parsed = LIMITED_FITNESS_TEXTS[level]
  // 0 and 3 already do no push-ups: 0+0 and 3+0 mean nothing more.
  return parsed !== undefined && !(isPushUpsExempt && (parsed === 0 || parsed === 3))
}

export function parseLimitedFitnessLevel(text: string): LimitedFitnessLevel | null {
  return LIMITED_FITNESS_TEXTS[splitLimitedFitnessText(text).level] ?? null
}

export function isPushUpsExemptText(text: string): boolean {
  const { level, isPushUpsExempt } = splitLimitedFitnessText(text)
  return isPushUpsExempt && level in LIMITED_FITNESS_TEXTS
}

export function describeSoldierMarks(soldier: Soldier): string[] {
  const marks = soldier.isPraying ? [PRAYING_LABEL] : []
  if (soldier.limitedFitnessLevel === null) return marks
  const level = soldier.limitedFitnessLevel
  const withZero = soldier.isPushUpsExempt && (level === 1 || level === 2)
  return [...marks, `כ"מ ${level}${withZero ? '+0' : ''}`]
}

// The optional details entered by hand, for showing next to a soldier's name.
export function describeSoldierDetails(soldier: Soldier): string[] {
  const level = testLevelOf(soldier)
  return [soldier.battalion ? `גדוד ${soldier.battalion}` : null, level ? `רמה ${level}` : null].filter(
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

// Women have two levels (1 יהלום/עוקץ, 2 any other combat role), men three; none where the
// battalion settles the track.
export function testLevelsOf(battalion: Battalion | null | undefined, gender: Gender | null): readonly TestLevel[] {
  if (battalionRoleNote(battalion)) return []
  return gender === 'F' ? [1, 2] : TEST_LEVELS
}

export function allowedTestLevel(
  battalion: Battalion | null | undefined,
  gender: Gender,
  level: TestLevel | null | undefined,
): TestLevel | null {
  return level && testLevelsOf(battalion, gender).includes(level) ? level : null
}

const LEVEL_OF_ROLE: Record<Gender, Record<RoleType, TestLevel>> = {
  M: { מיוחדות: 1, 'חי"ר': 2, 'שריון+הנדסה': 3, 'יהלום/עוקץ': 1 },
  F: { מיוחדות: 2, 'חי"ר': 2, 'שריון+הנדסה': 2, 'יהלום/עוקץ': 1 },
}

// The level to show and to edit, also for a soldier entered with a role before levels.
export function testLevelOf(
  soldier: Pick<Soldier, 'testLevel' | 'roleType' | 'gender' | 'battalion'>,
): TestLevel | null {
  if (battalionRoleNote(soldier.battalion)) return null
  if (soldier.testLevel) return soldier.testLevel
  return soldier.roleType ? LEVEL_OF_ROLE[soldier.gender][soldier.roleType] : null
}

export function parseTestLevel(text: string): TestLevel | null | 'unknown' {
  const normalized = normalizeText(text).replace(/^רמה /, '')
  if (normalized === '' || normalized === 'מטה') return null
  return TEST_LEVELS.find((level) => normalized === String(level)) ?? 'unknown'
}

export function parseBattalion(text: string): Battalion | null | 'unknown' {
  const normalized = normalizeText(text)
  if (normalized === '') return null
  return BATTALIONS.find((battalion) => normalized === battalion || normalized === `גדוד ${battalion}`) ?? 'unknown'
}
