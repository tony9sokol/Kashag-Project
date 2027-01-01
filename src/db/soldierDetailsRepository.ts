import { database } from './database'
import type { Gender } from './schema'
import { allowedTestLevel } from './soldierValidation'

// Quick fixes from the names and strength screens, for a list that came without these details.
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

export async function setStartWave(soldierId: string, startWaveId: string | null): Promise<void> {
  await database.soldiers.update(soldierId, { startWaveId, updatedAt: Date.now() })
}
