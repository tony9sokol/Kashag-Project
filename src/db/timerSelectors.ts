import { ALON_RULES } from '../scoring/rules/alonRules'
import type { Finish, Soldier, StartWave, Team } from './schema'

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

export function getStartedCompanies(waves: StartWave[]): Set<string> {
  return new Set(getActiveWaves(waves).flatMap((wave) => wave.companies ?? []))
}

export function findWaveOfCompany(waves: StartWave[], company: string): StartWave | null {
  return getActiveWaves(waves).find((wave) => (wave.companies ?? []).includes(company)) ?? null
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

// A marked soldier (מתפלל, כ"מ 1) runs with their own start group when it started on its
// own, and otherwise with their company: on the day it is not always known in advance
// whether a mark group gets a separate start. A praying soldier at כ"מ 1 tries the praying
// group first, then the כ"מ 1 group, then their team, then their company, then a start of
// everyone.
export function findWaveOfSoldier(waves: StartWave[], soldier: Soldier, teams: Team[] = []): StartWave | null {
  if (soldier.startWaveId) {
    const chosenWave = waves.find((wave) => wave.id === soldier.startWaveId && wave.cancelledAt === null)
    if (chosenWave) return chosenWave
  }
  for (const startGroupId of findStartGroupsOfSoldier(soldier)) {
    const wave = findWaveOfStartGroup(waves, startGroupId)
    if (wave) return wave
  }
  const company = teams.find((team) => team.id === soldier.teamId)?.company
  const letter = company === undefined ? null : aliasLetterOf(company, teams)
  return (
    findWaveOfTeam(waves, soldier.teamId) ??
    (company === undefined ? null : findWaveOfCompany(waves, company)) ??
    (letter === null ? null : findWaveOfCompany(waves, letter)) ??
    findOpenWave(waves)
  )
}

// A company named in full (הראל) is also started by its first letter (ה), as long as no
// company is called just that letter and no other company starts with it.
export function aliasLetterOf(company: string, teams: Team[]): string | null {
  const letter = company.trim().charAt(0)
  if (!letter || company.trim() === letter) return null
  const companies = new Set(teams.map((team) => team.company.trim()))
  if (companies.has(letter)) return null
  const sharing = [...companies].filter((each) => each.charAt(0) === letter)
  return sharing.length === 1 ? letter : null
}

// A start of everyone (still) waiting: whoever has no start of their own ran in it.
export function findOpenWave(waves: StartWave[]): StartWave | null {
  return (
    waves.find(
      (wave) =>
        wave.cancelledAt === null &&
        wave.teamIds.length === 0 &&
        wave.markGroups.length === 0 &&
        (wave.companies ?? []).length === 0,
    ) ?? null
  )
}

export function findStartGroupsOfSoldier(soldier: Soldier): string[] {
  const limitedFitnessGroup =
    soldier.limitedFitnessLevel === null
      ? undefined
      : ALON_RULES.limitedFitnessStartGroupIds[soldier.limitedFitnessLevel]
  // A praying soldier runs with the praying men's or women's start when there is one, and
  // otherwise with the praying start of both.
  const prayingGroups = soldier.isPraying
    ? [ALON_RULES.prayingStartGroupIdsByGender[soldier.gender], ALON_RULES.prayingStartGroupId]
    : []
  return [...prayingGroups, limitedFitnessGroup].filter(
    (startGroupId): startGroupId is string => startGroupId !== undefined,
  )
}
