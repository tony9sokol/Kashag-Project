import { ALON_RULES } from '../scoring/rules/alonRules'
import type { Finish, Soldier, StartWave } from './schema'

export function getActiveWaves(waves: StartWave[]): StartWave[] {
  return waves.filter((wave) => wave.cancelledAt === null).sort((first, second) => first.startedAt - second.startedAt)
}

export function getStartedWaves(waves: StartWave[], currentTime: number): StartWave[] {
  return getActiveWaves(waves).filter((wave) => wave.startedAt <= currentTime)
}

export function getCountdownWave(waves: StartWave[], currentTime: number): StartWave | null {
  return getActiveWaves(waves).find((wave) => wave.startedAt > currentTime) ?? null
}

export function getLiveFinishes(finishes: Finish[]): Finish[] {
  return finishes.filter((finish) => finish.deletedAt === null).sort((first, second) => first.bib - second.bib)
}

export function getNextBib(finishes: Finish[]): number {
  const liveFinishes = getLiveFinishes(finishes)
  return liveFinishes.length === 0 ? 1 : liveFinishes[liveFinishes.length - 1].bib + 1
}

export function getFirstStartTime(waves: StartWave[]): number | null {
  const activeWaves = getActiveWaves(waves)
  return activeWaves.length === 0 ? null : activeWaves[0].startedAt
}

export function getStartedTeamIds(waves: StartWave[]): Set<string> {
  return new Set(getActiveWaves(waves).flatMap((wave) => wave.teamIds))
}

export function findWaveOfTeam(waves: StartWave[], teamId: string): StartWave | null {
  return getActiveWaves(waves).find((wave) => wave.teamIds.includes(teamId)) ?? null
}

export function getStartedMarkGroups(waves: StartWave[]): Set<string> {
  return new Set(getActiveWaves(waves).flatMap((wave) => wave.markGroups))
}

export function findWaveOfStartGroup(waves: StartWave[], startGroupId: string): StartWave | null {
  return getActiveWaves(waves).find((wave) => wave.markGroups.includes(startGroupId)) ?? null
}

export function findStartGroupOfSoldier(soldier: Soldier): string | null {
  if (soldier.isPraying) return ALON_RULES.prayingStartGroupId
  if (soldier.limitedFitnessLevel === null) return null
  return ALON_RULES.limitedFitnessStartGroupIds[soldier.limitedFitnessLevel] ?? null
}

export function findWaveOfSoldier(waves: StartWave[], soldier: Soldier): StartWave | null {
  const startGroupId = findStartGroupOfSoldier(soldier)
  return startGroupId ? findWaveOfStartGroup(waves, startGroupId) : findWaveOfTeam(waves, soldier.teamId)
}
