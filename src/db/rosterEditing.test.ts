import { describe, expect, it } from 'vitest'
import { database } from './database'
import {
  addQuickSoldier,
  addSoldierManually,
  removeSoldier,
  renameCompany,
  updateSoldier,
  type ManualSoldierInput,
} from './rosterEditing'
import { createTest } from './testsRepository'

const dana: ManualSoldierInput = {
  name: '  דנה   כהן ',
  teamName: '11',
  company: 'א',
  gender: 'F',
  isPraying: false,
  limitedFitnessLevel: null,
  battalion: null,
  testLevel: null,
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
    const { soldier } = await addSoldierManually(testId, { ...dana, battalion: 'רימון', testLevel: 1 })
    expect(await database.soldiers.get(soldier!.id)).toMatchObject({ battalion: 'רימון', testLevel: 1 })
  })

  it('keeps them when a file updates the list', async () => {
    const testId = await newTest()
    const { soldier } = await addSoldierManually(testId, { ...dana, battalion: 'רימון', testLevel: 2 })
    const { buildRosterPreview } = await import('../import/validateRosterRows')
    const { replaceRoster } = await import('../import/importRoster')
    const preview = buildRosterPreview([
      ['שם מלא', 'צוות', 'פלוגה', 'מין'],
      ['דנה כהן', '11', 'א', 'בת'],
    ])
    if (!preview.isReadable) throw new Error('unreadable')
    await replaceRoster(testId, preview.rows)
    expect(await database.soldiers.get(soldier!.id)).toMatchObject({ battalion: 'רימון', testLevel: 2 })
  })
})

describe('addQuickSoldier', () => {
  const runner = {
    name: 'רונית שחר',
    gender: 'F' as const,
    startWaveId: 'wave-2',
    battalion: null,
    testLevel: null,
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
      testLevel: null,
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
      testLevel: null,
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

describe('updateSoldier', () => {
  it('changes the details and keeps the results and finish number', async () => {
    const testId = await newTest()
    const { soldier } = await addSoldierManually(testId, dana)
    await database.soldiers.update(soldier!.id, { bib: 7, pushUps: 20 })
    const result = await updateSoldier(soldier!.id, { ...dana, name: 'דנה לוי', teamName: '12', testLevel: 1 })
    expect(result.error).toBeUndefined()
    const saved = await database.soldiers.get(soldier!.id)
    expect(saved).toMatchObject({ name: 'דנה לוי', bib: 7, pushUps: 20, testLevel: 1 })
    const team = await database.teams.get(saved!.teamId)
    expect(team).toMatchObject({ name: '12', company: 'א' })
  })

  it('refuses a name already in that team', async () => {
    const testId = await newTest()
    await addSoldierManually(testId, dana)
    const { soldier } = await addSoldierManually(testId, { ...dana, name: 'אורי לוי' })
    expect((await updateSoldier(soldier!.id, { ...dana, name: 'דנה כהן' })).error).toContain('כבר ברשימה')
  })
})

describe('renameCompany', () => {
  it('renames a company, and merges a team that matches one already there', async () => {
    const testId = await newTest()
    const { soldier: inA } = await addSoldierManually(testId, { ...dana, teamName: '2' })
    // An older list named the company in full; a typed company is only a letter now.
    await database.teams.bulkAdd([
      { id: 'arbel-2', testId, name: '2', company: 'ארבל', battalion: null },
      { id: 'arbel-3', testId, name: '3', company: 'ארבל', battalion: null },
    ])
    const inArbel = { ...inA!, id: 'uri', name: 'אורי לוי', teamId: 'arbel-2' }
    await database.soldiers.add(inArbel)
    const arbelTeam = inArbel.teamId
    await database.startWaves.add({
      id: 'wave',
      testId,
      waveNumber: 1,
      label: 'א',
      teamIds: [inA!.teamId, arbelTeam],
      markGroups: [],
      startedAt: 1,
      cancelledAt: null,
    })
    await renameCompany(testId, 'ארבל', 'א')
    const teams = await database.teams.where('testId').equals(testId).toArray()
    expect(teams.map((team) => [team.name, team.company]).sort()).toEqual([
      ['2', 'א'],
      ['3', 'א'],
    ])
    expect((await database.soldiers.get(inArbel.id))?.teamId).toBe(inA!.teamId)
    expect((await database.startWaves.get('wave'))?.teamIds).toEqual([inA!.teamId])
  })
})
