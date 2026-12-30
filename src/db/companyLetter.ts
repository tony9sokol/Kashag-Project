import type { Team } from './schema'

// Every company is one of six letters. A list or a typed name says it in many ways (בנטל,
// פלוגה ב, ב') and they all mean company ב.
export const COMPANY_LETTERS = ['א', 'ב', 'ג', 'ד', 'ה', 'ו'] as const

export function companyLetterOf(text: string): string | null {
  const cleaned = text
    .trim()
    .replace(/^פלוגה\s*/, '')
    .replace(/['"׳״`]/g, '')
    .trim()
  const letter = cleaned.charAt(0)
  return (COMPANY_LETTERS as readonly string[]).includes(letter) ? letter : null
}

// The company to save for a letter. A test whose list still names a company in full (דותן)
// keeps that name, so its runners stay in one company; otherwise the letter itself.
export function companyForLetter(letter: string, teams: Team[]): string {
  const named = [...new Set(teams.map((team) => team.company))].filter(
    (company) => company !== letter && companyLetterOf(company) === letter,
  )
  return named.length === 1 && !teams.some((team) => team.company === letter) ? named[0] : letter
}

// The company a list row or a typed name stands for: בנטל, פלוגה ב and ב' are all ב; a name
// that is none of the six letters (מפקצים) stays as written, as אחר.
export function companyOfList(text: string): string {
  return companyLetterOf(text) ?? text.trim().replace(/\s+/g, ' ')
}
