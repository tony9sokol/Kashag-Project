import { describe, expect, it } from 'vitest'
import { createTestWithTeams, registerSoldier } from '../testing/fixtures'
import { database } from './database'
import { assignBib } from './soldiersRepository'

describe('assignBib', () => {
  it('gives a number to a soldier and takes it from its previous holder', async () => {
    const { testId, teams } = await createTestWithTeams({ א: ['11'] })
    const firstId = await registerSoldier(testId, teams[0], 'דנה כהן', null)
    const secondId = await registerSoldier(testId, teams[0], 'אורי לוי', null)
    expect(await assignBib(testId, firstId, 4)).toBeNull()
    expect(await assignBib(testId, secondId, 4)).toBe('דנה כהן')
    expect((await database.soldiers.get(firstId))?.bib).toBeNull()
    expect((await database.soldiers.get(secondId))?.bib).toBe(4)
  })

  it('replaces the previous number of the same soldier', async () => {
    const { testId, teams } = await createTestWithTeams({ א: ['11'] })
    const soldierId = await registerSoldier(testId, teams[0], 'דנה כהן', null)
    await assignBib(testId, soldierId, 4)
    expect(await assignBib(testId, soldierId, 6)).toBeNull()
    expect((await database.soldiers.get(soldierId))?.bib).toBe(6)
  })
})
