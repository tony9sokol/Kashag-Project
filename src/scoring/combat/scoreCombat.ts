import type { Soldier, Test } from '../../db/schema'
import { COMBAT_TABLES, PRESS_LABELS, scoreReps, scoreTime, type CombatEvent } from './combatTables'
import { findCombatTrack, tableGenderOf, type CombatTrack } from './combatTracks'

// The weight of each exercise in a combat soldier's final score.
export const COMBAT_WEIGHTS: Record<CombatEvent, number> = {
  run: 0.3,
  pullUps: 0.2,
  press: 0.2,
  trapBar: 0.2,
  sprint: 0.1,
}

export const COMBAT_EVENTS: CombatEvent[] = ['run', 'pullUps', 'press', 'trapBar', 'sprint']

export interface CombatReport {
  track: CombatTrack
  scores: Record<CombatEvent, number | null>
  missing: CombatEvent[]
  // Rounded weighted score, once every exercise has a result.
  finalScore: number | null
  // Passed when the final score reaches the track's threshold score.
  outcome: 'passed' | 'failed' | null
}

export function testStageOf(test: Test) {
  return test.stage ?? 'end'
}

export function buildCombatReport(test: Test, soldier: Soldier, runSeconds: number | null): CombatReport | null {
  const track = findCombatTrack(soldier, testStageOf(test))
  if (!track) return null
  const gender = tableGenderOf(track, soldier)
  const scores: Record<CombatEvent, number | null> = {
    run: runSeconds === null ? null : scoreTime(COMBAT_TABLES.RUN[gender], runSeconds),
    sprint: isSet(soldier.sprintSeconds) ? scoreTime(COMBAT_TABLES.SPRINT[gender], soldier.sprintSeconds) : null,
    pullUps: isSet(soldier.pullUps) ? scoreReps(COMBAT_TABLES.PULL_UPS[track.level][gender], soldier.pullUps) : null,
    press: isSet(soldier.pressReps) ? scoreReps(COMBAT_TABLES.PRESS[track.level], soldier.pressReps) : null,
    trapBar: isSet(soldier.trapBarReps) ? scoreReps(COMBAT_TABLES.TRAP_BAR, soldier.trapBarReps) : null,
  }
  const missing = COMBAT_EVENTS.filter((event) => scores[event] === null)
  const finalScore = missing.length > 0 ? null : weightedScore(scores)
  return {
    track,
    scores,
    missing,
    finalScore,
    outcome: finalScore === null ? null : finalScore >= track.thresholdScore ? 'passed' : 'failed',
  }
}

export function weightedScore(scores: Record<CombatEvent, number | null>): number {
  // Rounded half up, as the course sheet does (71.5 is 72). The small epsilon keeps
  // floating point sums such as 61.49999 from rounding the wrong way.
  const total = COMBAT_EVENTS.reduce((sum, event) => sum + (scores[event] ?? 0) * COMBAT_WEIGHTS[event], 0)
  return Math.round(total + 1e-9)
}

export const COMBAT_EVENT_LABELS: Record<Exclude<CombatEvent, 'press'>, string> = {
  run: 'ריצת 3000',
  sprint: '2×150',
  pullUps: 'מתח',
  trapBar: 'טראפ בר',
}

export function combatEventLabel(event: CombatEvent, track: CombatTrack): string {
  return event === 'press' ? PRESS_LABELS[track.level] : COMBAT_EVENT_LABELS[event]
}

function isSet(value: number | null | undefined): value is number {
  return typeof value === 'number'
}
