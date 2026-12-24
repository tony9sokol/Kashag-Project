import { STAFF_BATTALIONS, type Gender, type Soldier, type TestStage } from '../../db/schema'
import type { CombatLevel } from './combatTables'

// A course track (מסלול) from the course's threshold sheet (ציון סף): which level's tables
// it uses, by which gender's tables, and the weighted score needed to pass.
export interface CombatTrack {
  id: string
  label: string
  level: CombatLevel
  // Women in a maneuvering track are measured by the men's tables.
  tableGender: Gender | 'own'
  thresholdScore: number
}

const track = (
  id: string,
  label: string,
  level: CombatLevel,
  thresholdScore: number,
  tableGender: Gender | 'own' = 'own',
) => ({
  id,
  label,
  level,
  tableGender,
  thresholdScore,
})

export const COMBAT_TRACKS = {
  selectB: track('select-b', 'מובחר ב׳', 3, 72),
  selectAManeuver: track('select-a-maneuver', 'מובחר א׳ מתמרן', 3, 66),
  advancedD: track('advanced-d', 'מתקדם ד׳', 2, 70),
  advancedCManeuver: track('advanced-c-maneuver', 'מתקדם ג׳ מתמרן', 2, 66),
  advancedB: track('advanced-b', 'מתקדם ב׳', 2, 61),
  womenAdapted1: track('women-adapted-1', 'מתקדמת ג׳ מותאמת 1', 3, 75),
  womenManeuver: track('women-maneuver', 'מתקדמת ג׳ מתמרנת', 2, 66, 'M'),
  womenAdapted2Prep: track('women-adapted-2-prep', 'מתקדמת ג׳ מותאמת 2 מכינה', 2, 68),
  womenAdaptedD: track('women-adapted-d', 'מתקדמת ד׳ מותאמת', 2, 71),
} satisfies Record<string, CombatTrack>

// Who is measured by which track. A soldier with no combat role or battalion, or of a staff
// battalion (אלון, ארז), is staff (מטה): run and push-ups. Opening tests use the start threshold; middle and final tests
// the end threshold.
export function findCombatTrack(soldier: Soldier, stage: TestStage): CombatTrack | null {
  const pick = (start: CombatTrack, end: CombatTrack) => (stage === 'start' ? start : end)
  if (soldier.battalion && STAFF_BATTALIONS.includes(soldier.battalion)) return null
  if (soldier.battalion === 'גפן') return COMBAT_TRACKS.selectB
  const level = soldier.testLevel
  if (level) {
    if (soldier.gender === 'F')
      return level === 1
        ? pick(COMBAT_TRACKS.womenAdapted1, COMBAT_TRACKS.womenManeuver)
        : pick(COMBAT_TRACKS.womenAdapted2Prep, COMBAT_TRACKS.womenAdaptedD)
    if (level === 3) return pick(COMBAT_TRACKS.advancedB, COMBAT_TRACKS.advancedCManeuver)
    if (level === 2) return pick(COMBAT_TRACKS.advancedD, COMBAT_TRACKS.selectAManeuver)
    return pick(COMBAT_TRACKS.selectAManeuver, COMBAT_TRACKS.selectB)
  }
  // Soldiers entered before test levels have a role.
  const role = soldier.roleType
  if (!role) return null
  if (role === 'יהלום/עוקץ') return pick(COMBAT_TRACKS.womenAdapted1, COMBAT_TRACKS.womenManeuver)
  if (soldier.gender === 'F') return pick(COMBAT_TRACKS.womenAdapted2Prep, COMBAT_TRACKS.womenAdaptedD)
  if (role === 'שריון+הנדסה') return pick(COMBAT_TRACKS.advancedB, COMBAT_TRACKS.advancedCManeuver)
  if (role === 'חי"ר') return pick(COMBAT_TRACKS.advancedD, COMBAT_TRACKS.selectAManeuver)
  return pick(COMBAT_TRACKS.selectAManeuver, COMBAT_TRACKS.selectB)
}

export function tableGenderOf(track: CombatTrack, soldier: Soldier): Gender {
  return track.tableGender === 'own' ? soldier.gender : track.tableGender
}
