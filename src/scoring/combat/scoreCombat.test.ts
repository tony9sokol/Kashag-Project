import { describe, expect, it } from 'vitest'
import { ROLE_TYPES, type Gender, type RoleType, type Soldier, type Test } from '../../db/schema'
import { testLevelOf } from '../../db/soldierValidation'
import { clockToSeconds } from '../rules/runRules'
import { COMBAT_TRACKS, findCombatTrack } from './combatTracks'
import { buildCombatReport, weightedScore } from './scoreCombat'

function soldier(gender: Gender, extra: Partial<Soldier> = {}): Soldier {
  return {
    id: 's',
    testId: 't',
    bib: 1,
    name: 'דנה',
    teamId: 'x',
    gender,
    isPraying: false,
    limitedFitnessLevel: null,
    updatedAt: 0,
    ...extra,
  }
}

const test = (stage: 'start' | 'end'): Test => ({ id: 't', name: 'כש"ג', createdAt: 0, stage }) as Test

// Rows of the course's threshold sheet (ציון סף): the results of a soldier exactly at the
// threshold, the scores the sheet gives them, and the threshold score.
const SHEET_ROWS: Array<{
  name: string
  gender: Gender
  role: RoleType
  stage: 'start' | 'end'
  run: string
  pullUps: number
  press: number
  trapBar: number
  sprint: string
  scores: [number, number, number, number, number]
  threshold: number
}> = [
  {
    name: 'מובחר ב׳',
    gender: 'M',
    role: 'מיוחדות',
    stage: 'end',
    run: '12:40',
    pullUps: 8,
    press: 7,
    trapBar: 6,
    sprint: '0:53',
    scores: [80, 65, 65, 70, 75],
    threshold: 72,
  },
  {
    name: 'מובחר א׳ מתמרן',
    gender: 'M',
    role: 'מיוחדות',
    stage: 'start',
    run: '12:50',
    pullUps: 7,
    press: 5,
    trapBar: 5,
    sprint: '0:55',
    scores: [78, 60, 60, 60, 70],
    threshold: 66,
  },
  {
    name: 'מתקדם ד׳',
    gender: 'M',
    role: 'חי"ר',
    stage: 'start',
    run: '13:30',
    pullUps: 8,
    press: 13,
    trapBar: 6,
    sprint: '0:57',
    scores: [70, 65, 75, 70, 65],
    threshold: 70,
  },
  {
    name: 'מתקדם ג׳ מתמרן',
    gender: 'M',
    role: 'שריון+הנדסה',
    stage: 'end',
    run: '14:00',
    pullUps: 7,
    press: 11,
    trapBar: 6,
    sprint: '0:58',
    scores: [65, 60, 70, 70, 65],
    threshold: 66,
  },
  {
    name: 'מתקדם ב׳',
    gender: 'M',
    role: 'שריון+הנדסה',
    stage: 'start',
    run: '14:15',
    pullUps: 6,
    press: 9,
    trapBar: 5,
    sprint: '0:59',
    scores: [62, 55, 65, 60, 65],
    threshold: 61,
  },
  {
    name: 'מתקדמת ג׳ מתמרנת',
    gender: 'F',
    role: 'יהלום/עוקץ',
    stage: 'end',
    run: '14:00',
    pullUps: 7,
    press: 11,
    trapBar: 6,
    sprint: '0:58',
    scores: [65, 60, 70, 70, 65],
    threshold: 66,
  },
  {
    name: 'מתקדמת ד׳ מותאמת',
    gender: 'F',
    role: 'חי"ר',
    stage: 'end',
    run: '17:00',
    pullUps: 8,
    press: 13,
    trapBar: 6,
    sprint: '1:05',
    scores: [71, 70, 75, 70, 65],
    threshold: 71,
  },
  {
    name: 'מתקדמת ג׳ מותאמת 2 מכינה',
    gender: 'F',
    role: 'חי"ר',
    stage: 'start',
    run: '17:32',
    pullUps: 7,
    press: 11,
    trapBar: 6,
    sprint: '1:07',
    scores: [67, 70, 70, 70, 60],
    threshold: 68,
  },
]

describe('combat scoring matches the course threshold sheet', () => {
  it.each(SHEET_ROWS)('$name', (row) => {
    const report = buildCombatReport(
      test(row.stage),
      soldier(row.gender, {
        roleType: row.role,
        pullUps: row.pullUps,
        pressReps: row.press,
        trapBarReps: row.trapBar,
        sprintSeconds: clockToSeconds(row.sprint),
      }),
      clockToSeconds(row.run),
    )!
    expect(report.track.label).toBe(row.name)
    const { run, pullUps, press, trapBar, sprint } = report.scores
    expect([run, pullUps, press, trapBar, sprint]).toEqual(row.scores)
    expect(report.track.thresholdScore).toBe(row.threshold)
    // Exactly at the threshold passes.
    expect(report.finalScore).toBe(row.threshold)
    expect(report.outcome).toBe('passed')
  })

  it('rounds half up like the sheet (71.5 is 72)', () => {
    expect(weightedScore({ run: 80, pullUps: 65, press: 65, trapBar: 70, sprint: 75 })).toBe(72)
  })

  it('women in יהלום/עוקץ start on the women tables at level 3', () => {
    const report = buildCombatReport(
      test('start'),
      soldier('F', { roleType: 'יהלום/עוקץ', pullUps: 5, pressReps: 11, trapBarReps: 6, sprintSeconds: 58 }),
      clockToSeconds('14:47'),
    )!
    expect(report.track).toBe(COMBAT_TRACKS.womenAdapted1)
    expect(report.scores).toMatchObject({ run: 85, pullUps: 65, press: 80, trapBar: 70, sprint: 80 })
    expect(report.outcome).toBe('passed')
  })
})

describe('findCombatTrack', () => {
  it('maps roles and stages to tracks', () => {
    const cases: Array<[Gender, RoleType | null, string | null, 'start' | 'end', string | null]> = [
      ['M', 'שריון+הנדסה', null, 'start', 'מתקדם ב׳'],
      ['M', 'שריון+הנדסה', null, 'end', 'מתקדם ג׳ מתמרן'],
      ['M', 'חי"ר', null, 'start', 'מתקדם ד׳'],
      ['M', 'חי"ר', null, 'end', 'מובחר א׳ מתמרן'],
      ['M', 'מיוחדות', null, 'start', 'מובחר א׳ מתמרן'],
      ['M', 'מיוחדות', null, 'end', 'מובחר ב׳'],
      ['M', null, 'גפן', 'start', 'מובחר ב׳'],
      ['F', null, 'גפן', 'end', 'מובחר ב׳'],
      ['F', 'יהלום/עוקץ', null, 'start', 'מתקדמת ג׳ מותאמת 1'],
      ['F', 'יהלום/עוקץ', null, 'end', 'מתקדמת ג׳ מתמרנת'],
      ['F', 'שריון+הנדסה', null, 'start', 'מתקדמת ג׳ מותאמת 2 מכינה'],
      ['F', 'מיוחדות', null, 'end', 'מתקדמת ד׳ מותאמת'],
      ['M', null, null, 'end', null],
      ['F', null, 'רימון', 'end', null],
      // אלון and ארז have no combat soldiers, whatever role a list gives.
      ['M', 'חי"ר', 'אלון', 'end', null],
      ['M', 'שריון+הנדסה', 'ארז', 'start', null],
      ['F', 'יהלום/עוקץ', 'ארז', 'end', null],
      ['M', 'חי"ר', 'רימון', 'end', 'מובחר א׳ מתמרן'],
    ]
    for (const [gender, roleType, battalion, stage, label] of cases)
      expect(
        findCombatTrack(soldier(gender, { roleType, battalion: battalion as Soldier['battalion'] }), stage)?.label ??
          null,
      ).toBe(label)
  })

  it('waits for every exercise before a final score', () => {
    const report = buildCombatReport(test('end'), soldier('M', { roleType: 'חי"ר', pullUps: 10 }), 800)!
    expect(report.missing).toEqual(['press', 'trapBar', 'sprint'])
    expect(report.finalScore).toBeNull()
    expect(report.outcome).toBeNull()
  })
})

describe('combat track by test level', () => {
  const at = (gender: 'M' | 'F', testLevel: 1 | 2 | 3) =>
    (['start', 'end'] as const).map(
      (stage) => findCombatTrack({ gender, testLevel, battalion: null } as Soldier, stage)?.id,
    )
  it('matches the track of the role each level stands for', () => {
    expect(at('M', 1)).toEqual(['select-a-maneuver', 'select-b'])
    expect(at('M', 2)).toEqual(['advanced-d', 'select-a-maneuver'])
    expect(at('M', 3)).toEqual(['advanced-b', 'advanced-c-maneuver'])
    expect(at('F', 1)).toEqual(['women-adapted-1', 'women-maneuver'])
    expect(at('F', 2)).toEqual(['women-adapted-2-prep', 'women-adapted-d'])
  })

  it('gives a soldier entered with a role the same track as the level shown for them', () => {
    for (const gender of ['M', 'F'] as const)
      for (const roleType of ROLE_TYPES) {
        if (gender === 'M' && roleType === 'יהלום/עוקץ') continue
        const byRole = { gender, roleType, battalion: null } as Soldier
        const byLevel = { gender, testLevel: testLevelOf(byRole), battalion: null } as Soldier
        for (const stage of ['start', 'end'] as const)
          expect(findCombatTrack(byLevel, stage)).toBe(findCombatTrack(byRole, stage))
      }
  })
})
