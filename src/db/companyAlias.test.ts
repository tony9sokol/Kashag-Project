import { describe, expect, it } from 'vitest'
import type { Soldier, StartWave, Team } from './schema'
import { aliasLetterOf, findWaveOfSoldier } from './timerSelectors'
import { findWaitingCompanies } from '../screens/timer/waitingCompanies'

const team = (id: string, company: string): Team => ({ id, testId: 't', name: id, company })
const teams = [team('1', 'א'), team('2', 'הראל'), team('3', 'בנטל'), team('4', 'גולן'), team('5', 'גבעתי')]
const wave = (id: string, companies: string[]): StartWave => ({
  id,
  testId: 't',
  waveNumber: 1,
  label: companies.join(' '),
  teamIds: [],
  markGroups: [],
  companies,
  startedAt: 0,
  cancelledAt: null,
})
const soldierIn = (teamId: string) =>
  ({
    id: 's',
    testId: 't',
    bib: null,
    name: 'x',
    teamId,
    gender: 'M',
    isPraying: false,
    limitedFitnessLevel: null,
    updatedAt: 0,
  }) as Soldier

describe('company by its first letter', () => {
  it('lets ה stand for הראל and ב for בנטל, but not a letter two companies share or a company named by the letter', () => {
    expect(aliasLetterOf('הראל', teams)).toBe('ה')
    expect(aliasLetterOf('בנטל', teams)).toBe('ב')
    expect(aliasLetterOf('גולן', teams)).toBeNull()
    expect(aliasLetterOf('א', teams)).toBeNull()
    expect(aliasLetterOf('אלון', teams)).toBeNull()
  })

  it('times הראל from a start of ה', () => {
    const waves = [wave('h', ['ה'])]
    expect(findWaveOfSoldier(waves, soldierIn('2'), teams)?.id).toBe('h')
    expect(findWaveOfSoldier(waves, soldierIn('3'), teams)).toBeNull()
  })

  it('offers הראל instead of the bare letter, and counts it started by its letter', () => {
    const data = { test: { id: 't' }, teams, soldiers: [], waves: [], finishes: [] } as never
    const waiting = findWaitingCompanies(data)
    expect(waiting).toContain('הראל')
    expect(waiting).not.toContain('ה')
    expect(waiting).not.toContain('ב')
    expect(waiting).toContain('ג')
    const started = findWaitingCompanies({ ...(data as object), waves: [wave('h', ['ה'])] } as never)
    expect(started).not.toContain('הראל')
  })
})
