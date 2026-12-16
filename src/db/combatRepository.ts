import { database } from './database'

export type CombatField = 'sprintSeconds' | 'pullUps' | 'pressReps' | 'trapBarReps'

export async function setCombatResult(soldierId: string, field: CombatField, value: number | null): Promise<void> {
  await database.soldiers.update(soldierId, { [field]: value, updatedAt: Date.now() })
}
