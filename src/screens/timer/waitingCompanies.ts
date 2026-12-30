import { QUICK_COMPANY } from '../../db/rosterEditing'
import type { TestData } from '../../db/schema'
import { aliasLetterOf, findOpenWave, getStartedCompanies, getStartedTeamIds } from '../../db/timerSelectors'

// Companies that can always be started, even before anyone is listed. Companies from the
// list are added after them.
export const FIXED_COMPANIES = ['א', 'ב', 'ג', 'ד', 'ה', 'ו']

// א to ו, then the list's other companies. A company is waiting until it started by name or
// all its listed teams started.
export function findWaitingCompanies(testData: TestData): string[] {
  if (findOpenWave(testData.waves)) return []
  const listed = [...new Set(testData.teams.map((team) => team.company))]
    .filter((company) => company !== QUICK_COMPANY && !FIXED_COMPANIES.includes(company))
    .sort((first, second) => first.localeCompare(second, 'he'))
  const startedByName = getStartedCompanies(testData.waves)
  const startedTeamIds = getStartedTeamIds(testData.waves)
  // A letter that stands for a listed company (ה for הראל) is not offered on its own.
  const aliases = new Set(listed.map((company) => aliasLetterOf(company, testData.teams)))
  return [...FIXED_COMPANIES.filter((letter) => !aliases.has(letter)), ...listed].filter((company) => {
    if (startedByName.has(company)) return false
    const letter = aliasLetterOf(company, testData.teams)
    if (letter !== null && startedByName.has(letter)) return false
    const teams = testData.teams.filter((team) => team.company === company)
    return teams.length === 0 || teams.some((team) => !startedTeamIds.has(team.id))
  })
}
