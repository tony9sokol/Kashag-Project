import { describe, expect, it } from 'vitest'
import type { Soldier, TestData } from '../db/schema'
import { finalOutcome, finalStatusLabel } from '../export/resultsColumns'
import { buildSoldierReports, calculateRunSeconds } from './soldierReports'

const START_TIME = 1_000_000

function buildTestData(): TestData {
  return {
    test: {
      id: 'test',
      name: 'test',
      kind: 'alon',
      status: 'open',
      createdAt: 0,
      timerDeviceId: null,
      timerEndedAt: null,
    },
    teams: [
      { id: 'team-1', testId: 'test', name: '11', company: 'א' },
      { id: 'team-2', testId: 'test', name: '21', company: 'ב' },
    ],
    soldiers: [
      soldier('first', 'team-1', 1, 'דנה'),
      soldier('second', 'team-2', 2, 'אורי'),
      soldier('third', 'team-2', null, 'בני'),
    ],
    waves: [
      {
        id: 'wave-1',
        testId: 'test',
        waveNumber: 1,
        label: 'א',
        teamIds: ['team-1'],
        markGroups: [],
        startedAt: START_TIME,
        cancelledAt: null,
      },
      {
        id: 'wave-2',
        testId: 'test',
        waveNumber: 2,
        label: 'ב',
        teamIds: ['team-2'],
        markGroups: [],
        startedAt: START_TIME + 60_000,
        cancelledAt: null,
      },
    ],
    finishes: [
      { id: 'finish-1', testId: 'test', bib: 1, finishedAt: START_TIME + 700_400, deviceId: 'device', deletedAt: null },
      { id: 'finish-2', testId: 'test', bib: 2, finishedAt: START_TIME + 760_000, deviceId: 'device', deletedAt: null },
    ],
  }
}

function soldier(id: string, teamId: string, bib: number | null, name: string): Soldier {
  return {
    id,
    testId: 'test',
    bib,
    name,
    teamId,
    gender: 'M',
    isPraying: false,
    limitedFitnessLevel: null,
    updatedAt: 0,
  }
}

describe('calculateRunSeconds', () => {
  const testData = buildTestData()

  it('subtracts the start of the soldier wave, in whole seconds', () => {
    expect(calculateRunSeconds(testData, testData.soldiers[0])).toBe(700)
    expect(calculateRunSeconds(testData, testData.soldiers[1])).toBe(700)
  })

  it('has no time without a bib', () => {
    expect(calculateRunSeconds(testData, testData.soldiers[2])).toBeNull()
  })

  it('ignores a cancelled wave and a deleted finish', () => {
    const changed = buildTestData()
    changed.waves[0].cancelledAt = 1
    changed.finishes[1].deletedAt = 1
    expect(calculateRunSeconds(changed, changed.soldiers[0])).toBeNull()
    expect(calculateRunSeconds(changed, changed.soldiers[1])).toBeNull()
  })
})

describe('calculateRunSeconds with a start group mark', () => {
  it('times a marked soldier from the wave of the mark group', () => {
    const testData = buildTestData()
    testData.soldiers[0] = { ...testData.soldiers[0], isPraying: true }
    testData.waves.push({
      id: 'wave-3',
      testId: 'test',
      waveNumber: 3,
      label: 'מתפלל/ת',
      teamIds: [],
      markGroups: ['מתפלל'],
      startedAt: START_TIME + 100_000,
      cancelledAt: null,
    })
    expect(calculateRunSeconds(testData, testData.soldiers[0])).toBe(600)
  })

  it('times a marked soldier from their company wave when the mark group did not start on its own', () => {
    const testData = buildTestData()
    const praying = { ...testData.soldiers[0], isPraying: true }
    const limited = { ...testData.soldiers[0], limitedFitnessLevel: 1 as const }
    expect(calculateRunSeconds(testData, praying)).toBe(calculateRunSeconds(testData, testData.soldiers[0]))
    expect(calculateRunSeconds(testData, limited)).toBe(calculateRunSeconds(testData, testData.soldiers[0]))
  })

  it('has no time when neither the mark group nor the company started', () => {
    const testData = buildTestData()
    testData.waves = []
    expect(calculateRunSeconds(testData, { ...testData.soldiers[0], isPraying: true })).toBeNull()
  })
})

describe('buildSoldierReports', () => {
  it('sorts by company, team and name', () => {
    const reports = buildSoldierReports(buildTestData())
    expect(reports.map((report) => report.soldier.name)).toEqual(['דנה', 'אורי', 'בני'])
    expect(reports[0].company).toBe('א')
  })

  it('gives כ"מ 2 the push-up score as the final score, with no finish number needed', () => {
    const data = buildTestData()
    data.soldiers[2] = { ...data.soldiers[2], gender: 'F', limitedFitnessLevel: 2, pushUps: 10 }
    const report = buildSoldierReports(data).find((each) => each.soldier.name === 'בני')!
    expect(report).toMatchObject({ pushUpsScore: 70, finalScore: 70, timingIssue: null })
    expect(report.score).toMatchObject({ grade: 'pushUpsOnly', status: 'passed' })
  })

  it('passes or fails כ"מ 1+0 by the walk alone, and exempts כ"מ 2+0 from the whole test', () => {
    const data = buildTestData()
    data.soldiers[0] = { ...data.soldiers[0], limitedFitnessLevel: 1, isPushUpsExempt: true }
    data.soldiers[2] = { ...data.soldiers[2], limitedFitnessLevel: 2, isPushUpsExempt: true }
    data.finishes[0] = { ...data.finishes[0], finishedAt: START_TIME + 62 * 60_000 }
    const byName = (name: string) => buildSoldierReports(data).find((each) => each.soldier.name === name)!
    expect(byName('דנה')).toMatchObject({ pushUps: 'exempt', score: { grade: 'walking', status: 'passed' } })
    expect(finalOutcome(byName('דנה'))).toBe('passed')
    data.finishes[0] = { ...data.finishes[0], finishedAt: START_TIME + 67 * 60_000 }
    expect(finalOutcome(byName('דנה'))).toBe('failed')
    expect(byName('בני')).toMatchObject({
      finalScore: null,
      timingIssue: null,
      score: { grade: 'exempt', status: 'exempt' },
    })
    expect(finalStatusLabel(byName('בני'))).toBe('פטור מהמבחן')
  })

  it('gives a passed walk the push-up score as the final score, and a failed walk none', () => {
    const data = buildTestData()
    data.soldiers[0] = { ...data.soldiers[0], limitedFitnessLevel: 1, pushUps: 20 }
    data.finishes[0] = { ...data.finishes[0], finishedAt: START_TIME + 62 * 60_000 }
    const walker = () => buildSoldierReports(data).find((each) => each.soldier.name === 'דנה')!
    expect(walker()).toMatchObject({ pushUpsScore: 70, finalScore: 70 })
    data.finishes[0] = { ...data.finishes[0], finishedAt: START_TIME + 67 * 60_000 }
    expect(walker()).toMatchObject({ finalScore: null, score: { grade: 'walking', status: 'failed' } })
  })
})

describe('start group of a soldier', () => {
  it('starts limited fitness level 2 with the company and level 1 with its own group', () => {
    const testData = buildTestData()
    testData.waves.push({
      id: 'wave-3',
      testId: 'test',
      waveNumber: 3,
      label: 'כ"מ 1',
      teamIds: [],
      markGroups: ['כ"מ 1'],
      startedAt: START_TIME + 100_000,
      cancelledAt: null,
    })
    const levelTwo = { ...testData.soldiers[0], limitedFitnessLevel: 2 as const }
    const levelOne = { ...testData.soldiers[0], limitedFitnessLevel: 1 as const }
    expect(calculateRunSeconds(testData, levelTwo)).toBe(700)
    expect(calculateRunSeconds(testData, levelOne)).toBe(600)
  })

  it('starts a praying soldier with the praying group even at limited fitness level 1', () => {
    const testData = buildTestData()
    testData.waves.push({
      id: 'wave-3',
      testId: 'test',
      waveNumber: 3,
      label: 'מתפלל/ת',
      teamIds: [],
      markGroups: ['מתפלל'],
      startedAt: START_TIME + 200_000,
      cancelledAt: null,
    })
    const prayingAndLimited = { ...testData.soldiers[0], isPraying: true, limitedFitnessLevel: 1 as const }
    expect(calculateRunSeconds(testData, prayingAndLimited)).toBe(500)
  })

  it('times a runner added from a finish number from the wave chosen for them', () => {
    const testData = buildTestData()
    const runner = { ...testData.soldiers[0], teamId: 'no-team', startWaveId: 'wave-2' }
    expect(calculateRunSeconds(testData, runner)).toBe(640)
  })

  it('starts a praying soldier at כ"מ 1 with the כ"מ 1 group when the praying group did not start', () => {
    const testData = buildTestData()
    testData.waves.push({
      id: 'wave-3',
      testId: 'test',
      waveNumber: 3,
      label: 'כ"מ 1',
      teamIds: [],
      markGroups: ['כ"מ 1'],
      startedAt: START_TIME + 100_000,
      cancelledAt: null,
    })
    const prayingAndLimited = { ...testData.soldiers[0], isPraying: true, limitedFitnessLevel: 1 as const }
    expect(calculateRunSeconds(testData, prayingAndLimited)).toBe(600)
  })
})
