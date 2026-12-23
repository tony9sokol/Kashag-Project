import type { Gender, TestData } from '../db/schema'
import { getFirstStartTime } from '../db/timerSelectors'
import { rulesOfTest } from '../scoring/rules/rulesOfTest'
import { formatSeconds } from '../lib/timeFormatting'
import { combatEventLabel } from '../scoring/combat/scoreCombat'
import { buildSoldierReports, type SoldierReport } from '../scoring/soldierReports'
import { entryIdFor, lockForName, normalizeNameForLookup, unlockWithName } from './nameLock'

// One cadet's result, as their own page shows it. Only what they need: no notes, marks,
// battalion, role, or times that are still to be checked.
export interface CadetResult {
  name: string
  team: string
  company: string
  gender: Gender
  runSeconds: number
  score: number | null
  isWalking: boolean
  // Place among the cadets of the same gender who ran (not walking), and how many ran.
  rank: number | null
  rankedCount: number
  passUpToSeconds: number
  // A combat soldier's track, exercises and weighted score against the track's threshold.
  combat?: {
    track: string
    threshold: number
    events: Array<{ label: string; value: string | null; score: number | null }>
    finalScore: number | null
    isPassed: boolean | null
  }
  // Push-ups, once counted: reps (null when exempt), their score, and the weighted final.
  pushUps?: { reps: number | null; score: number | null; finalScore: number | null; isPassed: boolean }
}

// The cadets' copy of a test: its name and dates, and one locked entry per name.
export interface PublishedTest {
  id: string
  name: string
  testDate: number
  publishedUntil: number
  resultCount: number
  entries: Record<string, string>
}

export const PUBLISH_DURATION_MILLISECONDS = 48 * 60 * 60 * 1000

export function isPublished(test: { publishedUntil?: number | null }, now: number): boolean {
  return typeof test.publishedUntil === 'number' && test.publishedUntil > now
}

export function buildCadetResults(testData: TestData): CadetResult[] {
  const rules = rulesOfTest(testData.test)
  const timed = buildSoldierReports(testData).filter(
    (report) => report.runSeconds !== null && report.score.status !== 'toReview',
  )
  const ranked = (gender: Gender) =>
    timed
      .filter((report) => report.soldier.gender === gender && !['walking', 'pushUpsOnly'].includes(report.score.grade))
      .sort((first, second) => first.runSeconds! - second.runSeconds!)
  const rankings = { M: ranked('M'), F: ranked('F') }
  return timed.map((report) => {
    const isWalking = report.score.grade === 'walking'
    const sameGender = rankings[report.soldier.gender]
    return {
      name: report.soldier.name,
      team: report.teamName,
      company: report.company,
      gender: report.soldier.gender,
      runSeconds: report.runSeconds!,
      score: report.score.runScore,
      isWalking,
      rank: isWalking ? null : sameGender.findIndex((other) => other.runSeconds! >= report.runSeconds!) + 1,
      rankedCount: sameGender.length,
      passUpToSeconds: rules.thresholdsByGender[report.soldier.gender].passUpToSeconds,
      ...(report.combat && { combat: describeCombat(report) }),
      ...(!report.combat &&
        report.pushUps !== 'missing' && {
          pushUps: {
            reps: report.pushUps === 'exempt' ? null : (report.soldier.pushUps ?? null),
            score: report.pushUpsScore,
            finalScore: report.finalScore,
            isPassed: report.pushUps !== 'failed',
          },
        }),
    }
  })
}

export function describePublishedTest(testData: TestData): Omit<PublishedTest, 'resultCount' | 'entries'> {
  return {
    id: testData.test.id,
    name: testData.test.name,
    testDate: getFirstStartTime(testData.waves) ?? testData.test.createdAt,
    publishedUntil: testData.test.publishedUntil ?? 0,
  }
}

export async function lockPublishedTest(
  description: Omit<PublishedTest, 'resultCount' | 'entries'>,
  results: CadetResult[],
): Promise<PublishedTest> {
  // Two cadets with the same name share one entry and both appear when it is opened.
  const byName = new Map<string, CadetResult[]>()
  for (const result of results) {
    const normalized = normalizeNameForLookup(result.name)
    byName.set(normalized, [...(byName.get(normalized) ?? []), result])
  }
  const entries: Record<string, string> = {}
  for (const [normalized, sameName] of byName)
    entries[await entryIdFor(description.id, normalized)] = await lockForName(description.id, normalized, sameName)
  return { ...description, resultCount: results.length, entries }
}

export async function findCadetResults(test: PublishedTest, typedName: string): Promise<CadetResult[] | null> {
  const normalized = normalizeNameForLookup(typedName)
  if (!normalized) return null
  const locked = test.entries?.[await entryIdFor(test.id, normalized)]
  return locked ? unlockWithName<CadetResult[]>(test.id, normalized, locked) : null
}

function describeCombat(report: SoldierReport): NonNullable<CadetResult['combat']> {
  const combat = report.combat!
  const { soldier } = report
  const reps = (value: number | null | undefined) => (typeof value === 'number' ? String(value) : null)
  return {
    track: combat.track.label,
    threshold: combat.track.thresholdScore,
    events: [
      {
        label: '2×150',
        value: typeof soldier.sprintSeconds === 'number' ? formatSeconds(soldier.sprintSeconds) : null,
        score: combat.scores.sprint,
      },
      { label: 'מתח', value: reps(soldier.pullUps), score: combat.scores.pullUps },
      { label: combatEventLabel('press', combat.track), value: reps(soldier.pressReps), score: combat.scores.press },
      { label: 'טראפ בר', value: reps(soldier.trapBarReps), score: combat.scores.trapBar },
    ],
    finalScore: combat.finalScore,
    isPassed: combat.outcome === null ? null : combat.outcome === 'passed',
  }
}
