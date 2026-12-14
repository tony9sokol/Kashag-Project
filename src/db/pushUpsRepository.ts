import { database } from './database'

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
