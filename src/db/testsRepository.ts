import { createId, database } from './database'
import { ALON_RULES } from '../scoring/rules/alonRules'
import type { Test, TestKind } from './schema'

export interface NewTestInput {
  name: string
  kind: TestKind
}

export async function createTest(input: NewTestInput): Promise<string> {
  const test = buildNewTest(input)
  await database.tests.add(test)
  return test.id
}

export async function closeTest(testId: string): Promise<void> {
  await database.tests.update(testId, { status: 'closed' })
}

export async function reopenTest(testId: string): Promise<void> {
  await database.tests.update(testId, { status: 'open' })
}

// Removes the test and everything recorded in it. With the team login on, it is removed
// from every phone of the team.
export async function deleteTest(testId: string): Promise<void> {
  const tables = [database.teams, database.soldiers, database.startWaves, database.finishes] as const
  await database.transaction('rw', [database.tests, ...tables], async () => {
    for (const table of tables) await table.where('testId').equals(testId).delete()
    await database.tests.delete(testId)
  })
}

function buildNewTest(input: NewTestInput): Test {
  return {
    id: createId(),
    name: input.name.trim(),
    kind: input.kind,
    rules: ALON_RULES,
    status: 'open',
    createdAt: Date.now(),
    timerDeviceId: null,
    timerEndedAt: null,
  }
}
