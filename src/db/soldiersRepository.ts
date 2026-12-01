import { createId, database } from './database'
import type { Gender, Soldier } from './schema'

export interface SoldierInput {
  bib: number | null
  name: string
  teamId: string
  gender: Gender
  track: string | null
  mark: string | null
}

export interface ExistingSoldierReference {
  soldierId: string
  expectedUpdatedAt: number
}

export type SoldierSaveResult =
  | { isSaved: true; soldierId: string }
  | { isSaved: false; reason: 'numTaken'; takenByName: string }
  | { isSaved: false; reason: 'cadetTaken'; existingBib: number | null }
  | { isSaved: false; reason: 'moved' }

export async function saveSoldier(
  testId: string,
  input: SoldierInput,
  existing: ExistingSoldierReference | null,
): Promise<SoldierSaveResult> {
  return database.transaction('rw', database.soldiers, async () => {
    const soldiers = await database.soldiers.where('testId').equals(testId).toArray()
    const conflict = findSaveConflict(soldiers, input, existing)
    if (conflict) return conflict
    const soldierId = existing?.soldierId ?? createId()
    await database.soldiers.put(buildSoldier(testId, soldierId, input))
    return { isSaved: true, soldierId }
  })
}

export async function addSoldiers(testId: string, inputs: SoldierInput[]): Promise<void> {
  await database.soldiers.bulkAdd(inputs.map((input) => buildSoldier(testId, createId(), input)))
}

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

async function findSoldierWithBib(testId: string, bib: number): Promise<Soldier | undefined> {
  return database.soldiers
    .where('testId')
    .equals(testId)
    .filter((soldier) => soldier.bib === bib)
    .first()
}

export async function removeSoldier(soldier: Soldier): Promise<void> {
  await database.transaction('rw', database.soldiers, database.stationResults, async () => {
    await database.stationResults.where('soldierId').equals(soldier.id).delete()
    await database.soldiers.delete(soldier.id)
  })
}

export function normalizeSoldierName(name: string): string {
  return name.trim().replace(/\s+/g, ' ')
}

function findSaveConflict(
  soldiers: Soldier[],
  input: SoldierInput,
  existing: ExistingSoldierReference | null,
): SoldierSaveResult | null {
  if (existing && hasMoved(soldiers, existing)) return { isSaved: false, reason: 'moved' }
  const otherSoldiers = soldiers.filter((soldier) => soldier.id !== existing?.soldierId)
  const bibHolder = input.bib === null ? undefined : otherSoldiers.find((soldier) => soldier.bib === input.bib)
  if (bibHolder) return { isSaved: false, reason: 'numTaken', takenByName: bibHolder.name }
  const sameCadet = otherSoldiers.find((soldier) => isSameCadet(soldier, input))
  if (sameCadet) return { isSaved: false, reason: 'cadetTaken', existingBib: sameCadet.bib }
  return null
}

function hasMoved(soldiers: Soldier[], existing: ExistingSoldierReference): boolean {
  const stored = soldiers.find((soldier) => soldier.id === existing.soldierId)
  return !stored || stored.updatedAt !== existing.expectedUpdatedAt
}

function isSameCadet(soldier: Soldier, input: SoldierInput): boolean {
  return soldier.name === normalizeSoldierName(input.name) && soldier.teamId === input.teamId
}

function buildSoldier(testId: string, soldierId: string, input: SoldierInput): Soldier {
  return { ...input, id: soldierId, testId, name: normalizeSoldierName(input.name), updatedAt: Date.now() }
}
