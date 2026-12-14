import type { Soldier, Test } from '../../db/schema'
import { rulesOfTest } from './rulesOfTest'
import type { RunRules } from './runRules'

// Which score tables a soldier is measured against. Everyone is staff (מטה) for now;
// combat levels 2 and 3 will be chosen from the soldier's battalion and role type once
// their tables are in.
export type ScoreProfile = 'staff'

export function profileOfSoldier(_soldier: Soldier): ScoreProfile {
  return 'staff'
}

export function rulesOfSoldier(test: Test, soldier: Soldier): RunRules {
  const profile = profileOfSoldier(soldier)
  switch (profile) {
    case 'staff':
      return rulesOfTest(test)
  }
}
