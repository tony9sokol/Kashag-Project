import { describe, expect, it } from 'vitest'
import { database } from '../db/database'
import type { Team } from '../db/schema'
import { createTestWithTeams, registerSoldier } from '../testing/fixtures'
import { parseCsv } from './csv'
import { replaceRoster } from './importRoster'
import { parseRosterFile } from './parseRosterFile'
import { planRosterReplacement } from './rosterReplacement'
import { buildRosterTemplate, TEMPLATE_FILE_NAME } from './rosterTemplate'
import { buildRosterPreview, type PreviewRow } from './validateRosterRows'

const HEADER = ['שם מלא', 'צוות', 'פלוגה', 'מין', 'סימון']
const TEMPLATE_ROUND_TRIP_TIMEOUT_MILLISECONDS = 30_000

function readableRows(cells: string[][], teams: Team[]): PreviewRow[] {
  const preview = buildRosterPreview(cells, teams)
  if (!preview.isReadable) throw new Error('Preview not readable')
  return preview.rows
}

async function soldiersOf(testId: string) {
  const soldiers = await database.soldiers.where('testId').equals(testId).toArray()
  return soldiers.map((soldier) => [soldier.name, soldier.bib, soldier.gender, soldier.mark]).sort()
}

describe('parseCsv', () => {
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
    expect(buildRosterPreview([['שם מלא']], [])).toEqual({ isReadable: false, missingHeaders: ['צוות', 'מין'] })
  })

  it('marks row errors', () => {
    const rows = readableRows(
      [HEADER, ['דנה כהן', '11', 'א', 'בת', ''], ['דנה  כהן', '11', 'א', 'בת', ''], ['א', '99', '', 'x', 'אחר']],
      [],
    )
    expect(rows.map((row) => row.errors)).toEqual([
      [],
      ['החייל מופיע פעמיים בקובץ'],
      ['חסר שם מלא', 'מין לא מוכר (בן או בת)', 'סימון לא מוכר', 'צוות חדש צריך פלוגה'],
    ])
  })

  it(
    'accepts its own template example rows without errors',
    async () => {
      const template = await buildRosterTemplate()
      const file = new File([await template.arrayBuffer()], TEMPLATE_FILE_NAME)
      const rows = readableRows(await parseRosterFile(file), [])
      expect(rows.map((row) => row.errors)).toEqual([[], [], []])
      expect(rows.map((row) => row.values.genderText)).toEqual(['בן', 'בת', 'בן'])
    },
    TEMPLATE_ROUND_TRIP_TIMEOUT_MILLISECONDS,
  )
})

describe('replaceRoster', () => {
  it('replaces the list, keeps the numbers of soldiers who stay and creates new teams', async () => {
    const { testId, teams } = await createTestWithTeams({ א: ['11'] })
    await registerSoldier(testId, teams[0], 'דנה כהן', 4, 'F')
    await registerSoldier(testId, teams[0], 'יוצא מהרשימה', 7)
    const rows = readableRows([HEADER, ['דנה כהן', '11', '', 'בת', 'מתפלל'], ['אורי לוי', '21', 'ב', 'בן', '']], teams)

    const plan = planRosterReplacement(rows, teams, await database.soldiers.where('testId').equals(testId).toArray())
    expect([plan.added.length, plan.kept.length, plan.removed.length]).toEqual([1, 1, 1])

    await replaceRoster(testId, rows)
    expect(await soldiersOf(testId)).toEqual([
      ['אורי לוי', null, 'M', null],
      ['דנה כהן', 4, 'F', 'מתפלל'],
    ])
    const newTeam = await database.teams
      .where('testId')
      .equals(testId)
      .filter((team) => team.name === '21')
      .first()
    expect(newTeam?.company).toBe('ב')
  })

  it('refuses a file with errors and leaves the list as it was', async () => {
    const { testId, teams } = await createTestWithTeams({ א: ['11'] })
    await registerSoldier(testId, teams[0], 'דנה כהן', null, 'F')
    const rows = readableRows([HEADER, ['אורי לוי', '11', '', 'לא ידוע', '']], teams)
    await expect(replaceRoster(testId, rows)).rejects.toThrow()
    expect(await soldiersOf(testId)).toEqual([['דנה כהן', null, 'F', null]])
  })
})
