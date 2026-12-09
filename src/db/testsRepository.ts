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
