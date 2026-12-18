import type { Battalion, Team } from './schema'

// A team is its number within a company within a battalion: team 3 of company א in one
// battalion is not team 3 of company א in another, nor team 3 of company ב.
export interface TeamKey {
  name: string
  company: string
  battalion?: Battalion | null
}

export function isSameTeam(team: Team, key: TeamKey): boolean {
  return (
    team.name === key.name.trim() &&
    team.company === key.company.trim() &&
    (team.battalion ?? null) === (key.battalion ?? null)
  )
}

export function findTeam(teams: Team[], key: TeamKey): Team | undefined {
  return teams.find((team) => isSameTeam(team, key))
}

export function teamKeyOf(key: TeamKey): string {
  return `${key.battalion ?? ''}|${key.company.trim()}|${key.name.trim()}`
}

// When only a team number is typed: the one team with that number (in that battalion, if
// one was chosen), to suggest its company. Several teams with the number suggest nothing.
export function findOnlyTeamNamed(teams: Team[], name: string, battalion?: Battalion | null): Team | undefined {
  const matching = teams.filter(
    (team) => team.name === name.trim() && (battalion == null || (team.battalion ?? null) === battalion),
  )
  return matching.length === 1 ? matching[0] : undefined
}
