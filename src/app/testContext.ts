import { useOutletContext } from 'react-router'
import type { TestData } from '../db/schema'

export interface TestContext {
  testData: TestData
  isReadOnly: boolean
}

export function useTestContext(): TestContext {
  return useOutletContext<TestContext>()
}
