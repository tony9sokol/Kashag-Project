import type { Test } from '../../db/schema'
import { ALON_RULES } from './alonRules'
import type { RunRules } from './runRules'

// Always the tables of this version of the app. A test keeps a copy of the rules from when it
// was made, but a phone still running an older version saves an older copy (one test was made
// with no women's push-up table), so the copy is not used for scoring.
export function rulesOfTest(_test: Test): RunRules {
  return ALON_RULES
}
