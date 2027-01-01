import { describe, expect, it } from 'vitest'
import type { Soldier, StartWave } from './schema'
import { findWaveOfSoldier } from './timerSelectors'

const wave = (id: string, markGroups: string[], companies: string[] = []): StartWave => ({
  id,
  testId: 't',
  waveNumber: 1,
  label: id,
  teamIds: [],
  markGroups,
  companies,
  startedAt: 0,
  cancelledAt: null,
})
const runner = (gender: 'M' | 'F', isPraying: boolean) =>
  ({
    id: 's',
    testId: 't',
    bib: null,
    name: 'x',
    teamId: 'team',
    gender,
    isPraying,
    limitedFitnessLevel: null,
    updatedAt: 0,
  }) as Soldier
const teams = [{ id: 'team', testId: 't', name: '1', company: 'א' }]

describe('praying men and women apart', () => {
  it('times a praying soldier from the start of their gender', () => {
    const waves = [wave('men', ['מתפללים']), wave('women', ['מתפללות']), wave('a', [], ['א'])]
    expect(findWaveOfSoldier(waves, runner('M', true), teams)?.id).toBe('men')
    expect(findWaveOfSoldier(waves, runner('F', true), teams)?.id).toBe('women')
    expect(findWaveOfSoldier(waves, runner('F', false), teams)?.id).toBe('a')
  })

  it('keeps the praying start of both, as in a test that ran it that way', () => {
    const waves = [wave('praying', ['מתפלל']), wave('a', [], ['א'])]
    expect(findWaveOfSoldier(waves, runner('M', true), teams)?.id).toBe('praying')
    expect(findWaveOfSoldier(waves, runner('F', true), teams)?.id).toBe('praying')
  })

  it('sends praying women with no start of their own to their company', () => {
    const waves = [wave('men', ['מתפללים']), wave('a', [], ['א'])]
    expect(findWaveOfSoldier(waves, runner('F', true), teams)?.id).toBe('a')
  })
})
