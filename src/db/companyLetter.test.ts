import { describe, expect, it } from 'vitest'
import { companyForLetter, companyLetterOf } from './companyLetter'

const team = (company: string) => ({ id: company, testId: 't', name: '1', company })

describe('companyLetterOf', () => {
  it('reads the letter however a list writes the company', () => {
    expect(companyLetterOf('ב')).toBe('ב')
    expect(companyLetterOf('בנטל')).toBe('ב')
    expect(companyLetterOf('פלוגה ב')).toBe('ב')
    expect(companyLetterOf("ב'")).toBe('ב')
    expect(companyLetterOf(' הראל ')).toBe('ה')
    expect(companyLetterOf('ו׳')).toBe('ו')
  })

  it('knows no company outside א to ו', () => {
    expect(companyLetterOf('ז')).toBeNull()
    expect(companyLetterOf('מפקצים')).toBeNull()
    expect(companyLetterOf('')).toBeNull()
  })
})

describe('companyForLetter', () => {
  it('is the letter, or the one full name of it an older list used', () => {
    expect(companyForLetter('ב', [])).toBe('ב')
    expect(companyForLetter('ד', [team('דותן'), team('בנטל')])).toBe('דותן')
    expect(companyForLetter('ד', [team('דותן'), team('ד')])).toBe('ד')
  })
})
