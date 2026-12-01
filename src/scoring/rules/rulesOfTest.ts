import type { Test } from '../../db/schema'
import { ALON_RULES } from './alonRules'
import type { RunRules } from './runRules'

export function rulesOfTest(test: Test): RunRules {
  return { ...ALON_RULES, ...test.rules }
}
