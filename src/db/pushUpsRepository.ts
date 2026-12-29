import { database } from './database'
import type { Gender } from './schema'
import { allowedTestLevel } from './soldierValidation'

export async function setPushUps(soldierId: string, pushUps: number | null): Promise<void> {
  await database.soldiers.update(soldierId, { pushUps, isPushUpsExempt: false, updatedAt: Date.now() })
}

export async function setPushUpsExempt(soldierId: string, isExempt: boolean): Promise<void> {
  await database.soldiers.update(soldierId, {
    isPushUpsExempt: isExempt,
    ...(isExempt ? { pushUps: null } : {}),
    updatedAt: Date.now(),
  })
}

// Quick fixes from the strength screen, for a list that came without these details.
export async function setGender(soldierId: string, gender: Gender): Promise<void> {
  await database.transaction('rw', database.soldiers, async () => {
    const soldier = await database.soldiers.get(soldierId)
    if (!soldier || soldier.gender === gender) return
    const testLevel = allowedTestLevel(soldier.battalion, gender, soldier.testLevel)
    await database.soldiers.update(soldierId, { gender, testLevel, updatedAt: Date.now() })
  })
}

export async function setPraying(soldierId: string, isPraying: boolean): Promise<void> {
  await database.soldiers.update(soldierId, { isPraying, updatedAt: Date.now() })
}
