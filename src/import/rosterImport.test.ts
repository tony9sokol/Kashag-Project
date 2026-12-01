import { describe, expect, it } from 'vitest'
import { database } from '../db/database'
import { loadTestData } from '../db/hooks'
import { createTestWithTeams, registerSoldier } from '../testing/fixtures'
import { parseCsv } from './csv'
import { importRosterRows } from './importRoster'
import { buildRosterPreview } from './validateRosterRows'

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

describe('roster import', () => {
  const header = ['מספר', 'שם מלא', 'צוות', 'פלוגה', 'מין', 'סימון']

  it('reports missing required columns', () => {
    const preview = buildRosterPreview([['שם מלא']], { teams: [], soldiers: [] })
    expect(preview).toEqual({ isReadable: false, missingHeaders: ['צוות', 'מין'] })
  })

  it('marks row errors before saving', async () => {
    const { testId, teams } = await createTestWithTeams({ א: ['11'] })
    await registerSoldier(testId, teams[0], 'קיים כבר', 5)
    const testData = await loadTestData(testId)
    if (!testData) throw new Error('Missing test')
    const preview = buildRosterPreview(
      [
        header,
        ['', 'דנה כהן', '11', '', 'נ', ''],
        ['5', 'אורי לוי', '11', '', 'ב', ''],
        ['', 'א', '99', '', 'x', 'אחר'],
        ['', 'קיים כבר', '11', '', 'ב', ''],
      ],
      testData,
    )
    if (!preview.isReadable) throw new Error('Preview not readable')
    expect(preview.rows.map((row) => row.errors)).toEqual([
      [],
      ['המספר כבר רשום'],
      ['חסר שם מלא', 'מין לא מוכר (ב/נ)', 'סימון לא מוכר', 'צוות חדש צריך פלוגה'],
      ['החייל כבר רשום בצוות'],
    ])
  })

  it('imports valid rows and creates new teams with their company', async () => {
    const { testId } = await createTestWithTeams({ א: ['11'] })
    const testData = await loadTestData(testId)
    if (!testData) throw new Error('Missing test')
    const preview = buildRosterPreview(
      [
        header,
        ['3', 'דנה כהן', '11', '', 'נ', 'מתפלל'],
        ['', 'אורי לוי', '21', 'ב', 'ב', ''],
        ['', 'שגוי', '', '', '', ''],
      ],
      testData,
    )
    if (!preview.isReadable) throw new Error('Preview not readable')
    expect(await importRosterRows(testId, preview.rows)).toBe(2)
    const soldiers = await database.soldiers.where('testId').equals(testId).toArray()
    const teams = await database.teams.where('testId').equals(testId).toArray()
    expect(soldiers.map((soldier) => [soldier.name, soldier.bib, soldier.gender, soldier.mark]).sort()).toEqual([
      ['אורי לוי', null, 'M', null],
      ['דנה כהן', 3, 'F', 'מתפלל'],
    ])
    expect(teams.find((team) => team.name === '21')?.company).toBe('ב')
  })
})
