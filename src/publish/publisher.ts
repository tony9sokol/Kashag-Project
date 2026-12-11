import { liveQuery } from 'dexie'
import type { RunTimerDatabase } from '../db/database'
import { loadTestData } from '../db/hooks'
import type { TestData } from '../db/schema'
import { buildPublishedTest, isPublished, type PublishedTest } from './publishedResults'

export interface PublishedResultsWriter {
  put(test: PublishedTest): void
  remove(testId: string): void
}

const REMOVED = 'removed'

// Keeps the cadets' copy in step with the team's data: a shown test is written again when
// its results change, and removed when it is switched off, expires or is deleted. Every
// team phone runs this and they all write the same content, so it does not matter which
// phone is online.
export function startPublishing(
  database: RunTimerDatabase,
  writer: PublishedResultsWriter,
  now: () => number = Date.now,
): () => void {
  const written = new Map<string, string>()
  let latest: TestData[] = []
  let expiryTimer: ReturnType<typeof setTimeout> | undefined

  function publish() {
    clearTimeout(expiryTimer)
    const currentTime = now()
    const shownIds = new Set<string>()
    for (const testData of latest) {
      if (!isPublished(testData.test, currentTime)) continue
      shownIds.add(testData.test.id)
      const published = buildPublishedTest(testData)
      const content = JSON.stringify(published)
      if (written.get(published.id) === content) continue
      written.set(published.id, content)
      writer.put(published)
    }
    // Includes tests seen for the first time that are not shown, so a copy left behind
    // (expired while every phone was closed) is cleaned up.
    const knownIds = new Set([...latest.map((testData) => testData.test.id), ...written.keys()])
    for (const testId of knownIds) {
      if (shownIds.has(testId) || written.get(testId) === REMOVED) continue
      written.set(testId, REMOVED)
      writer.remove(testId)
    }
    // Wake up when the next shown test expires, so it disappears for the cadets on time.
    const nextExpiry = Math.min(
      ...latest.map((testData) => testData.test.publishedUntil ?? Infinity).filter((time) => time > currentTime),
    )
    if (Number.isFinite(nextExpiry)) expiryTimer = setTimeout(publish, nextExpiry - currentTime + 1000)
  }

  const subscription = liveQuery(() => loadAllTestData(database)).subscribe({
    next: (allTestData) => {
      latest = allTestData
      publish()
    },
    error: (error: unknown) => console.error('Publishing results failed', error),
  })
  return () => {
    clearTimeout(expiryTimer)
    subscription.unsubscribe()
  }
}

async function loadAllTestData(database: RunTimerDatabase): Promise<TestData[]> {
  const testIds = (await database.tests.toCollection().primaryKeys()) as string[]
  const allTestData = await Promise.all(testIds.map((testId) => loadTestData(testId, database)))
  return allTestData.filter((testData): testData is TestData => testData !== null)
}
