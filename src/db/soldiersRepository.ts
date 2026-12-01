import { database } from './database'
import type { Soldier } from './schema'

export async function assignBib(testId: string, soldierId: string, bib: number): Promise<string | null> {
  return database.transaction('rw', database.soldiers, async () => {
    const previousHolder = await findSoldierWithBib(testId, bib)
    const isSameSoldier = previousHolder?.id === soldierId
    if (previousHolder && !isSameSoldier)
      await database.soldiers.update(previousHolder.id, { bib: null, updatedAt: Date.now() })
    await database.soldiers.update(soldierId, { bib, updatedAt: Date.now() })
    return previousHolder && !isSameSoldier ? previousHolder.name : null
  })
}

export async function releaseBibs(testId: string, bibs: number[]): Promise<void> {
  await database.soldiers
    .where('testId')
    .equals(testId)
    .filter((soldier) => soldier.bib !== null && bibs.includes(soldier.bib))
    .modify({ bib: null, updatedAt: Date.now() })
}

export function normalizeSoldierName(name: string): string {
  return name.trim().replace(/\s+/g, ' ')
}

async function findSoldierWithBib(testId: string, bib: number): Promise<Soldier | undefined> {
  return database.soldiers
    .where('testId')
    .equals(testId)
    .filter((soldier) => soldier.bib === bib)
    .first()
}
