import { afterEach, describe, expect, it, vi } from 'vitest'
import { RunTimerDatabase } from '../db/database'
import type { Finish, Soldier, StartWave, Test } from '../db/schema'
import { startPublishing, type PublishedResultsWriter } from './publisher'
import { findCadetResults, PUBLISH_DURATION_MILLISECONDS, type PublishedTest } from './publishedResults'
import { buildResultsUrl, deriveResultsToken, readResultsTokenFromPath } from './resultsLink'

const NOW = 1_800_000_000_000
const START = NOW - 3_600_000

const test: Test = {
  id: 'test-1',
  name: 'כש"ג אמצע',
  kind: 'alon',
  status: 'open',
  createdAt: START - 1000,
  timerDeviceId: null,
  timerEndedAt: null,
}

function soldier(id: string, name: string, bib: number | null, extra: Partial<Soldier> = {}): Soldier {
  return {
    id,
    testId: test.id,
    bib,
    name,
    teamId: 'team-1',
    gender: 'M',
    isPraying: false,
    limitedFitnessLevel: null,
    updatedAt: 0,
    ...extra,
  }
}

const wave: StartWave = {
  id: 'wave-1',
  testId: test.id,
  waveNumber: 1,
  label: 'א',
  teamIds: ['team-1'],
  markGroups: [],
  startedAt: START,
  cancelledAt: null,
}

function finish(bib: number, seconds: number): Finish {
  return { id: `f${bib}`, testId: test.id, bib, finishedAt: START + seconds * 1000, deviceId: 'd', deletedAt: null }
}

const KNOWN_NAMES = ['דנה כהן', 'אורי לוי', 'נועה ברק', 'דנה כהן-לוי']

// Who can be found in a published copy, by trying the names a cadet might type.
async function namesIn(published: PublishedTest): Promise<string[]> {
  const found = await Promise.all(KNOWN_NAMES.map((name) => findCadetResults(published, name)))
  return found.flatMap((results) => results ?? []).map((result) => result.name)
}

let databases: RunTimerDatabase[] = []
let stops: Array<() => void> = []

async function openWith(publishedUntil: number | null) {
  const database = new RunTimerDatabase(`publish-${crypto.randomUUID()}`)
  databases.push(database)
  await database.tests.add({ ...test, publishedUntil })
  await database.teams.add({ id: 'team-1', testId: test.id, name: '11', company: 'א' })
  await database.soldiers.bulkAdd([
    soldier('s1', 'דנה כהן', 1, { notes: 'פקטור 3', battalion: 'אלון' }),
    soldier('s2', 'אורי לוי', null),
  ])
  await database.startWaves.add(wave)
  await database.finishes.add(finish(1, 900))
  const writer = { put: vi.fn(), remove: vi.fn() } satisfies PublishedResultsWriter
  stops.push(startPublishing(database, writer, () => Date.now()))
  return { database, writer }
}

afterEach(async () => {
  stops.forEach((stop) => stop())
  await Promise.all(databases.map((database) => database.delete()))
  databases = []
  stops = []
  vi.useRealTimers()
})

describe('startPublishing', () => {
  it('writes a shown test with only what cadets should see', async () => {
    vi.useFakeTimers({ now: NOW, toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    const { writer } = await openWith(NOW + PUBLISH_DURATION_MILLISECONDS)
    await vi.waitFor(() => expect(writer.put).toHaveBeenCalledOnce())
    const [published] = writer.put.mock.calls[0]
    expect(published).toMatchObject({ id: test.id, name: 'כש"ג אמצע', testDate: START })
    expect(await findCadetResults(published, 'כהן דנה')).toEqual([
      expect.objectContaining({ name: 'דנה כהן', team: '11', company: 'א', runSeconds: 900, rank: 1, rankedCount: 1 }),
    ])
    expect(await namesIn(published)).toEqual(['דנה כהן'])
    // No names in the copy itself: each result opens only with the full name.
    expect(JSON.stringify(published)).not.toContain('דנה')
    expect(JSON.stringify(published)).not.toContain('פקטור')
    expect(JSON.stringify(published)).not.toContain('אלון')
  })

  it('writes again when a result changes, and not when nothing changed', async () => {
    vi.useFakeTimers({ now: NOW, toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    const { database, writer } = await openWith(NOW + PUBLISH_DURATION_MILLISECONDS)
    await vi.waitFor(() => expect(writer.put).toHaveBeenCalledOnce())
    await database.soldiers.update('s1', { notes: 'פקטור 4' })
    await database.soldiers.update('s2', { bib: 2 })
    await database.finishes.add(finish(2, 950))
    await vi.waitFor(() => expect(writer.put.mock.calls.at(-1)?.[0].resultCount).toBe(2))
    const callsBefore = writer.put.mock.calls.length
    // A change cadets cannot see writes nothing; the next visible change writes exactly once.
    await database.soldiers.update('s1', { notes: 'פקטור 5' })
    await database.soldiers.update('s1', { name: 'דנה כהן-לוי' })
    await vi.waitFor(async () => expect(await namesIn(writer.put.mock.calls.at(-1)?.[0])).toContain('דנה כהן-לוי'))
    expect(writer.put.mock.calls.length).toBe(callsBefore + 1)
  })

  it('removes the copy when the test is switched off', async () => {
    vi.useFakeTimers({ now: NOW, toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    const { database, writer } = await openWith(NOW + PUBLISH_DURATION_MILLISECONDS)
    await vi.waitFor(() => expect(writer.put).toHaveBeenCalledOnce())
    await database.tests.update(test.id, { publishedUntil: null })
    await vi.waitFor(() => expect(writer.remove).toHaveBeenCalledWith(test.id))
  })

  it('removes the copy by itself when the 48 hours are over', async () => {
    vi.useFakeTimers({ now: NOW, toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    const { writer } = await openWith(NOW + 60_000)
    await vi.waitFor(() => expect(writer.put).toHaveBeenCalledOnce())
    expect(writer.remove).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(61_001)
    expect(writer.remove).toHaveBeenCalledWith(test.id)
  })

  it('cleans up a copy left behind for a test that is not shown', async () => {
    vi.useFakeTimers({ now: NOW, toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    const { writer } = await openWith(NOW - 1)
    await vi.waitFor(() => expect(writer.remove).toHaveBeenCalledWith(test.id))
    expect(writer.put).not.toHaveBeenCalled()
  })

  it('leaves out times that are still to be checked', async () => {
    vi.useFakeTimers({ now: NOW, toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    const { database, writer } = await openWith(NOW + PUBLISH_DURATION_MILLISECONDS)
    await database.teams.add({ id: 'team-late', testId: test.id, name: '12', company: 'א' })
    await database.soldiers.add(soldier('s3', 'נועה ברק', 3, { teamId: 'team-late' }))
    await database.finishes.add(finish(3, 1000))
    await vi.waitFor(() => expect(writer.put).toHaveBeenCalled())
    await vi.advanceTimersByTimeAsync(50)
    expect(await namesIn(writer.put.mock.calls.at(-1)?.[0])).toEqual(['דנה כהן'])
  })
})

describe('results link', () => {
  it('is the same for every phone of a team, differs between teams, and hides the code', async () => {
    const first = await deriveResultsToken('kashag-a-2026')
    expect(await deriveResultsToken('kashag-a-2026')).toBe(first)
    expect(await deriveResultsToken('kashag-b-2026')).not.toBe(first)
    expect(first).toMatch(/^[0-9a-f]{32}$/)
    expect(first).not.toContain('kashag')
  })

  it('reads the token back from the link', async () => {
    const token = await deriveResultsToken('kashag-a-2026')
    const url = new URL(buildResultsUrl(token, 'https://kashag-project.vercel.app'))
    expect(readResultsTokenFromPath(url.pathname)).toBe(token)
    expect(readResultsTokenFromPath('/tests/abc/timer')).toBeNull()
  })
})
