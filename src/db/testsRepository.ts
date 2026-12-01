import { createId, database } from './database'
import { DEFAULT_MINIMUM_RUN_SECONDS, type Team, type Test, type TestKind } from './schema'

export interface NewTestInput {
  name: string
  kind: TestKind
}

export async function createTest(input: NewTestInput): Promise<string> {
  const test = buildNewTest(input)
  await database.transaction('rw', database.tests, database.teams, async () => {
    const teamsToCopy = await findTeamsOfLatestTest()
    await database.tests.add(test)
    await database.teams.bulkAdd(teamsToCopy.map((team) => ({ ...team, id: createId(), testId: test.id })))
  })
  return test.id
}

export async function closeTest(testId: string): Promise<void> {
  await database.tests.update(testId, { status: 'closed' })
}

export async function updateMinimumRunSeconds(testId: string, minRunSeconds: number): Promise<void> {
  await database.tests.update(testId, { minRunSeconds })
}

function buildNewTest(input: NewTestInput): Test {
  return {
    id: createId(),
    name: input.name.trim(),
    kind: input.kind,
    minRunSeconds: DEFAULT_MINIMUM_RUN_SECONDS,
    status: 'open',
    createdAt: Date.now(),
    timerDeviceId: null,
    timerEndedAt: null,
  }
}

async function findTeamsOfLatestTest(): Promise<Team[]> {
  const latestTest = await database.tests.orderBy('createdAt').last()
  if (!latestTest) return []
  return database.teams.where('testId').equals(latestTest.id).toArray()
}
