import { describe, expect, it } from 'vitest'
import { createTestWithTeams, registerSoldier } from '../testing/fixtures'
import { database } from './database'
import { saveSoldier } from './soldiersRepository'

describe('saveSoldier', () => {
  it('refuses a bib that belongs to another soldier', async () => {
    const { testId, teams } = await createTestWithTeams({ א: ['11'] })
    await registerSoldier(testId, teams[0], 'דנה כהן', 7)
    const result = await saveSoldier(
      testId,
      { bib: 7, name: 'נועם לוי', teamId: teams[0].id, gender: 'M', track: null, mark: null },
      null,
    )
    expect(result).toEqual({ isSaved: false, reason: 'numTaken', takenByName: 'דנה כהן' })
  })

  it('refuses the same name and team twice', async () => {
    const { testId, teams } = await createTestWithTeams({ א: ['11'] })
    await registerSoldier(testId, teams[0], 'דנה כהן', 7)
    const result = await saveSoldier(
      testId,
      { bib: 8, name: ' דנה  כהן ', teamId: teams[0].id, gender: 'F', track: null, mark: null },
      null,
    )
    expect(result).toEqual({ isSaved: false, reason: 'cadetTaken', existingBib: 7 })
  })

  it('refuses an edit when the soldier changed since it was read', async () => {
    const { testId, teams } = await createTestWithTeams({ א: ['11'] })
    const soldierId = await registerSoldier(testId, teams[0], 'דנה כהן', 7)
    const stored = await database.soldiers.get(soldierId)
    const input = { bib: 9, name: 'דנה כהן', teamId: teams[0].id, gender: 'F' as const, track: null, mark: null }
    const staleReference = { soldierId, expectedUpdatedAt: (stored?.updatedAt ?? 0) - 1 }
    expect(await saveSoldier(testId, input, staleReference)).toEqual({ isSaved: false, reason: 'moved' })
  })

  it('lets a soldier keep its own bib when edited', async () => {
    const { testId, teams } = await createTestWithTeams({ א: ['11'] })
    const soldierId = await registerSoldier(testId, teams[0], 'דנה כהן', 7)
    const stored = await database.soldiers.get(soldierId)
    const input = { bib: 7, name: 'דנה כהן', teamId: teams[0].id, gender: 'F' as const, track: null, mark: 'מתפלל' }
    const result = await saveSoldier(testId, input, { soldierId, expectedUpdatedAt: stored?.updatedAt ?? 0 })
    expect(result).toEqual({ isSaved: true, soldierId })
  })
})
