import type { TestData } from '../db/schema'
import { getFirstStartTime } from '../db/timerSelectors'
import { buildSoldierReports } from '../scoring/soldierReports'

// What cadets see. Only what they need: no notes, marks, battalion, role, or times that
// are still to be checked.
export interface PublishedRow {
  name: string
  team: string
  company: string
  runSeconds: number
  score: number | null
  isWalking: boolean
}

export interface PublishedTest {
  id: string
  name: string
  testDate: number
  publishedUntil: number
  rows: PublishedRow[]
}

export const PUBLISH_DURATION_MILLISECONDS = 48 * 60 * 60 * 1000

export function isPublished(test: { publishedUntil?: number | null }, now: number): boolean {
  return typeof test.publishedUntil === 'number' && test.publishedUntil > now
}

export function buildPublishedTest(testData: TestData): PublishedTest {
  const rows = buildSoldierReports(testData)
    .filter((report) => report.runSeconds !== null && report.score.status !== 'toReview')
    .map((report) => ({
      name: report.soldier.name,
      team: report.teamName,
      company: report.company,
      runSeconds: report.runSeconds!,
      score: report.score.runScore,
      isWalking: report.score.grade === 'walking',
    }))
  return {
    id: testData.test.id,
    name: testData.test.name,
    testDate: getFirstStartTime(testData.waves) ?? testData.test.createdAt,
    publishedUntil: testData.test.publishedUntil ?? 0,
    rows,
  }
}
