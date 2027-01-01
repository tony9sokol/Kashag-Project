import { describe, expect, it } from 'vitest'
import { database } from '../db/database'
import { createTestWithTeams, registerSoldier } from '../testing/fixtures'
import { parseCsv } from './csv'
import { replaceRoster } from './importRoster'
import { parseRosterFile } from './parseRosterFile'
import { planRosterReplacement } from './rosterReplacement'
import { buildRosterTemplate, TEMPLATE_FILE_NAME } from './rosterTemplate'
import { buildRosterPreview, type PreviewRow } from './validateRosterRows'

const HEADER = ['שם מלא', 'צוות', 'פלוגה', 'מין', 'מתפלל', 'כ"מ']
const TEMPLATE_ROUND_TRIP_TIMEOUT_MILLISECONDS = 30_000

function readableRows(cells: string[][]): PreviewRow[] {
  const preview = buildRosterPreview(cells)
  if (!preview.isReadable) throw new Error('Preview not readable')
  return preview.rows
}

async function soldiersOf(testId: string) {
  const soldiers = await database.soldiers.where('testId').equals(testId).toArray()
  return soldiers
    .map((soldier) => [soldier.name, soldier.bib, soldier.gender, soldier.isPraying, soldier.limitedFitnessLevel])
    .sort()
}

async function teamsOf(testId: string) {
  const teams = await database.teams.where('testId').equals(testId).toArray()
  return teams.map((team) => [team.name, team.company]).sort()
}

describe('parseCsv', () => {
  it('keeps a quote mark inside an unquoted cell', () => {
    expect(parseCsv('שם מלא,כ"מ\nדנה כהן,כ"מ 2')).toEqual([
      ['שם מלא', 'כ"מ'],
      ['דנה כהן', 'כ"מ 2'],
    ])
  })

  it('reads quoted cells, semicolons and a byte order mark', () => {
    const text = '﻿שם מלא;צוות\r\n"כהן, דנה";11\r\n"אבי ""הגדול""";12\r\n\r\n'
    expect(parseCsv(text)).toEqual([
      ['שם מלא', 'צוות'],
      ['כהן, דנה', '11'],
      ['אבי "הגדול"', '12'],
    ])
  })
})

describe('roster preview', () => {
  it('reports missing required columns', () => {
    expect(buildRosterPreview([['שם מלא']])).toEqual({ isReadable: false, missingHeaders: ['צוות', 'פלוגה', 'מין'] })
  })

  it('accepts other spellings of the optional column headers', () => {
    const rows = readableRows([
      ['שם', 'צוות', 'פלוגה', 'מין', 'מתפללת', 'כ״מ'],
      ['דנה כהן', '11', 'א', 'בת', '✓', 'כ"מ 2'],
    ])
    expect(rows[0]).toMatchObject({ errors: [], values: { prayingText: '✓', limitedFitnessText: 'כ"מ 2' } })
  })

  it('marks row errors', () => {
    const rows = readableRows([
      HEADER,
      ['דנה כהן', '11', 'א', 'בת', '', ''],
      ['דנה  כהן', '11', 'א', 'בת', '', ''],
      ['א', '99', '', 'x', 'אולי', '4'],
      ['אורי לוי', '11', 'ב', 'בן', '', ''],
    ])
    expect(rows.map((row) => row.errors)).toEqual([
      [],
      ['החייל מופיע פעמיים בקובץ'],
      ['חסר שם מלא', 'מין לא מוכר (בן או בת)', 'מתפלל: כן או ריק', 'כ"מ: 0, 1, 2, 3, 1+0, 2+0 או ריק', 'חסרה פלוגה'],
      // Team 11 of company ב is another team than 11 of company א.
      [],
    ])
  })

  it(
    'accepts its own template example rows without errors',
    async () => {
      const template = await buildRosterTemplate()
      const file = new File([await template.arrayBuffer()], TEMPLATE_FILE_NAME)
      const rows = readableRows(await parseRosterFile(file))
      expect(rows.map((row) => row.errors)).toEqual([[], [], []])
      expect(rows.map((row) => row.values.genderText)).toEqual(['בן', 'בת', 'בן'])
    },
    TEMPLATE_ROUND_TRIP_TIMEOUT_MILLISECONDS,
  )
})

describe('replaceRoster', () => {
  it('saves every company as its letter, and keeps another company as written', async () => {
    const { testId } = await createTestWithTeams({ א: ['11'] })
    const rows = readableRows([
      HEADER,
      ['דנה כהן', '11', 'בנטל', 'בת', '', ''],
      ['אורי לוי', '11', 'פלוגה ב', 'בן', '', ''],
      ['גיל בר', '12', "ה'", 'בן', '', ''],
      ['נוי לוי', '13', 'מפקצים', 'בת', '', ''],
    ])
    expect(rows.map((row) => row.errors)).toEqual([[], [], [], []])
    await replaceRoster(testId, rows)
    expect(await teamsOf(testId)).toEqual([
      ['11', 'ב'],
      ['12', 'ה'],
      ['13', 'מפקצים'],
    ])
  })

  it('replaces the list and keeps the numbers of soldiers who stay', async () => {
    const { testId, teams } = await createTestWithTeams({ א: ['11'] })
    await registerSoldier(testId, teams[0], 'דנה כהן', 4, 'F')
    await registerSoldier(testId, teams[0], 'יוצא מהרשימה', 7)
    const rows = readableRows([HEADER, ['דנה כהן', '11', 'א', 'בת', 'כן', '1'], ['אורי לוי', '21', 'ב', 'בן', '', '2']])

    const plan = planRosterReplacement(rows, teams, await database.soldiers.where('testId').equals(testId).toArray())
    expect([plan.added.length, plan.kept.length, plan.removed.length]).toEqual([1, 1, 1])

    await replaceRoster(testId, rows)
    expect(await soldiersOf(testId)).toEqual([
      ['אורי לוי', null, 'M', false, 2],
      ['דנה כהן', 4, 'F', true, 1],
    ])
  })

  it('reads כ"מ 1+0 and 2+0 as the level and exempt from push-ups', async () => {
    const { testId } = await createTestWithTeams({ א: ['11'] })
    await replaceRoster(
      testId,
      readableRows([
        HEADER,
        ['גיל בר', '11', 'א', 'בן', '', '1+0', '', ''],
        ['נוי טל', '11', 'א', 'בת', '', 'כ"מ 2 + 0', '', ''],
        ['רון שגיא', '11', 'א', 'בן', '', '2', '', ''],
      ]),
    )
    const saved = await database.soldiers.where('testId').equals(testId).toArray()
    const byName = Object.fromEntries(saved.map((soldier) => [soldier.name, soldier]))
    expect(byName['גיל בר']).toMatchObject({ limitedFitnessLevel: 1, isPushUpsExempt: true })
    expect(byName['נוי טל']).toMatchObject({ limitedFitnessLevel: 2, isPushUpsExempt: true })
    expect(byName['רון שגיא']).toMatchObject({ limitedFitnessLevel: 2, isPushUpsExempt: false })
    const wrong = buildRosterPreview([HEADER, ['טל לוי', '11', 'א', 'בן', '', '+0', '', '']])
    expect(wrong.isReadable && wrong.rows[0].errors.join()).toContain('כ"מ')
  })

  it('reads battalion and test level, and keeps results recorded before a new list', async () => {
    const { testId, teams } = await createTestWithTeams({ א: ['11'] })
    const danaId = await registerSoldier(testId, teams[0], 'דנה כהן', 4, 'F')
    await database.soldiers.update(danaId, { pushUps: 12, pullUps: 6, roleType: 'מיוחדות' })
    const header = [...HEADER, 'גדוד', 'רמת מבחן']
    const rows = readableRows([
      header,
      ['דנה כהן', '11', 'א', 'בת', '', '', '', ''],
      ['אורי לוי', '11', 'א', 'בן', '', '', 'גפן', ''],
      ['גיל בר', '11', 'א', 'בן', '', '', 'רימון', '2'],
      ['נוי טל', '11', 'א', 'בת', '', '', '', 'רמה 1'],
      ['רון שגיא', '11', 'א', 'בן', '', '', 'ארז', '3'],
    ])
    await replaceRoster(testId, rows)
    const saved = await database.soldiers.where('testId').equals(testId).toArray()
    const byName = Object.fromEntries(saved.map((soldier) => [soldier.name, soldier]))
    // A soldier entered with a role before levels keeps it while the list gives no level.
    expect(byName['דנה כהן']).toMatchObject({ bib: 4, pushUps: 12, pullUps: 6, roleType: 'מיוחדות', testLevel: null })
    expect(byName['אורי לוי']).toMatchObject({ battalion: 'גפן', testLevel: null })
    expect(byName['גיל בר']).toMatchObject({ battalion: 'רימון', testLevel: 2 })
    expect(byName['נוי טל']).toMatchObject({ testLevel: 1 })
    // ארז has no combat soldiers: the level in the list does not count.
    expect(byName['רון שגיא']).toMatchObject({ battalion: 'ארז', testLevel: null })

    const wrong = buildRosterPreview([header, ['טל לוי', '11', 'א', 'בן', '', '', '', 'חי"ר']])
    expect(wrong.isReadable && wrong.rows[0].errors.join()).toContain('רמת מבחן')
    const womanAtThree = buildRosterPreview([header, ['נוי טל', '11', 'א', 'בת', '', '', '', '3']])
    expect(womanAtThree.isReadable && womanAtThree.rows[0].errors.join()).toContain('רמת מבחן לבנות')
  })

  it('builds the teams and companies from the file', async () => {
    const { testId } = await createTestWithTeams({ א: ['11', 'ישן'] })
    const rows = readableRows([HEADER, ['דנה כהן', '11', 'ג', 'בת', '', ''], ['אורי לוי', '21', 'ב', 'בן', '', '']])
    await replaceRoster(testId, rows)
    expect(await teamsOf(testId)).toEqual([
      ['11', 'ג'],
      ['21', 'ב'],
    ])
  })

  it('keeps a team that already started a wave', async () => {
    const { testId, teams } = await createTestWithTeams({ א: ['11'] })
    await database.startWaves.add({
      id: 'wave',
      testId,
      waveNumber: 1,
      label: 'א',
      teamIds: [teams[0].id],
      markGroups: [],
      startedAt: 0,
      cancelledAt: null,
    })
    await replaceRoster(testId, readableRows([HEADER, ['אורי לוי', '21', 'ב', 'בן', '', '']]))
    expect(await teamsOf(testId)).toEqual([
      ['11', 'א'],
      ['21', 'ב'],
    ])
  })

  it('refuses a file with errors and leaves the list as it was', async () => {
    const { testId, teams } = await createTestWithTeams({ א: ['11'] })
    await registerSoldier(testId, teams[0], 'דנה כהן', null, 'F')
    const rows = readableRows([HEADER, ['אורי לוי', '11', 'א', 'לא ידוע', '', '']])
    await expect(replaceRoster(testId, rows)).rejects.toThrow()
    expect(await soldiersOf(testId)).toEqual([['דנה כהן', null, 'F', false, null]])
  })
})
