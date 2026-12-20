import { describe, expect, it } from 'vitest'
import { database } from './database'
import { addQuickSoldier, addSoldierManually, removeSoldier, type ManualSoldierInput } from './rosterEditing'
import { createTest } from './testsRepository'

const dana: ManualSoldierInput = {
  name: '  דנה   כהן ',
  teamName: '11',
  company: 'א',
  gender: 'F',
  isPraying: false,
  limitedFitnessLevel: null,
  battalion: null,
  roleType: null,
  notes: '',
}

async function newTest(): Promise<string> {
  return createTest({ name: 'כש"ג', kind: 'alon' })
}

describe('addSoldierManually', () => {
  it('adds a soldier and creates their team', async () => {
    const testId = await newTest()
    const result = await addSoldierManually(testId, dana)
    expect(result.soldier).toMatchObject({ name: 'דנה כהן', bib: null, gender: 'F' })
    const teams = await database.teams.where('testId').equals(testId).toArray()
    expect(teams).toEqual([expect.objectContaining({ name: '11', company: 'א', id: result.soldier?.teamId })])
  })

  it('tells teams apart by company and battalion, not only by number', async () => {
    const testId = await newTest()
    await addSoldierManually(testId, dana)
    await addSoldierManually(testId, { ...dana, name: 'אורי לוי' })
    await addSoldierManually(testId, { ...dana, name: 'גיל בר', company: 'ב' })
    await addSoldierManually(testId, { ...dana, name: 'נוי טל', battalion: 'ארז' })
    const teams = await database.teams.where('testId').equals(testId).toArray()
    expect(teams.map((team) => [team.name, team.company, team.battalion ?? null]).sort()).toEqual([
      ['11', 'א', null],
      ['11', 'א', 'ארז'],
      ['11', 'ב', null],
    ])
    expect(await database.soldiers.where('testId').equals(testId).count()).toBe(4)
  })

  it('refuses the same name twice in a team', async () => {
    const testId = await newTest()
    await addSoldierManually(testId, dana)
    expect((await addSoldierManually(testId, dana)).error).toBe('דנה כהן כבר ברשימה בצוות 11')
  })

  it('needs a name, a team, and a company for a new team', async () => {
    const testId = await newTest()
    expect((await addSoldierManually(testId, { ...dana, name: 'ד' })).error).toBe('חסר שם מלא')
    expect((await addSoldierManually(testId, { ...dana, teamName: ' ' })).error).toBe('חסר צוות')
    expect((await addSoldierManually(testId, { ...dana, company: '' })).error).toBe('חסרה פלוגה')
    expect(await database.soldiers.where('testId').equals(testId).count()).toBe(0)
  })
})

describe('battalion and role', () => {
  it('saves the optional battalion and role', async () => {
    const testId = await newTest()
    const { soldier } = await addSoldierManually(testId, { ...dana, battalion: 'רימון', roleType: 'מיוחדות' })
    expect(await database.soldiers.get(soldier!.id)).toMatchObject({ battalion: 'רימון', roleType: 'מיוחדות' })
  })

  it('keeps them when a file updates the list', async () => {
    const testId = await newTest()
    const { soldier } = await addSoldierManually(testId, { ...dana, battalion: 'רימון', roleType: 'חי"ר' })
    const { buildRosterPreview } = await import('../import/validateRosterRows')
    const { replaceRoster } = await import('../import/importRoster')
    const preview = buildRosterPreview([
      ['שם מלא', 'צוות', 'פלוגה', 'מין'],
      ['דנה כהן', '11', 'א', 'בת'],
    ])
    if (!preview.isReadable) throw new Error('unreadable')
    await replaceRoster(testId, preview.rows)
    expect(await database.soldiers.get(soldier!.id)).toMatchObject({ battalion: 'רימון', roleType: 'חי"ר' })
  })
})

describe('addQuickSoldier', () => {
  const runner = {
    name: 'רונית שחר',
    gender: 'F' as const,
    startWaveId: 'wave-2',
    battalion: null,
    roleType: null,
    notes: '',
  }

  it('puts runners who are not on the list in one shared team with their wave', async () => {
    const testId = await newTest()
    await addQuickSoldier(testId, runner)
    await addQuickSoldier(testId, { ...runner, name: 'גיל אור', gender: 'M' })
    const teams = await database.teams.where('testId').equals(testId).toArray()
    expect(teams).toEqual([expect.objectContaining({ name: 'ללא צוות', company: 'ללא פלוגה' })])
    const soldiers = await database.soldiers.where('testId').equals(testId).toArray()
    expect(soldiers.map((soldier) => soldier.startWaveId)).toEqual(['wave-2', 'wave-2'])
  })

  it('refuses a name that is already on the list', async () => {
    const testId = await newTest()
    await addSoldierManually(testId, dana)
    expect((await addQuickSoldier(testId, { ...runner, name: 'דנה כהן' })).error).toBe(
      'דנה כהן כבר ברשימה. בוחרים מההצעות.',
    )
  })
})

describe('notes', () => {
  it('saves notes trimmed, and no notes as empty', async () => {
    const testId = await newTest()
    const withNotes = await addSoldierManually(testId, { ...dana, notes: '  פקטור 3 ' })
    const without = await addSoldierManually(testId, { ...dana, name: 'אורי לוי', notes: '   ' })
    expect(withNotes.soldier?.notes).toBe('פקטור 3')
    expect(without.soldier?.notes).toBeNull()
  })

  it('saves notes of a runner added on a finish number', async () => {
    const testId = await newTest()
    const { soldier } = await addQuickSoldier(testId, {
      name: 'רונית שחר',
      gender: 'F',
      startWaveId: 'wave-1',
      battalion: null,
      roleType: null,
      notes: 'פקטור 2',
    })
    expect(soldier?.notes).toBe('פקטור 2')
  })
})

describe('removeSoldier', () => {
  it('removes one soldier', async () => {
    const testId = await newTest()
    const { soldier } = await addSoldierManually(testId, dana)
    await removeSoldier(soldier!.id)
    expect(await database.soldiers.where('testId').equals(testId).count()).toBe(0)
  })

  it('puts a runner in their team and company when given', async () => {
    const runner = {
      name: 'רונית שחר',
      gender: 'F' as const,
      startWaveId: 'wave-2',
      battalion: null,
      roleType: null,
      notes: '',
    }
    const testId = await newTest()
    await addSoldierManually(testId, dana)
    await addQuickSoldier(testId, { ...runner, teamName: '11', company: 'א' })
    await addQuickSoldier(testId, { ...runner, name: 'גיל אור', teamName: '21', company: 'ב' })
    await addQuickSoldier(testId, { ...runner, name: 'נוי בר', company: 'ג' })
    const teams = await database.teams.where('testId').equals(testId).toArray()
    const teamOf = async (name: string) => {
      const soldier = (await database.soldiers.where('testId').equals(testId).toArray()).find((s) => s.name === name)
      const team = teams.find((candidate) => candidate.id === soldier?.teamId)
      return [team?.name, team?.company]
    }
    expect(await teamOf('רונית שחר')).toEqual(['11', 'א'])
    expect(await teamOf('גיל אור')).toEqual(['21', 'ב'])
    expect(await teamOf('נוי בר')).toEqual(['ללא צוות', 'ג'])
    expect(await addQuickSoldier(testId, { ...runner, name: 'טל גל', teamName: '99' })).toEqual({
      error: 'חסרה פלוגה לצוות',
    })
  })
})
