import type { Finish, TestData } from '../../db/schema'
import { findSoldierOfFinish } from '../finishTime'

// The next number without a name after the one just named, wrapping to earlier ones,
// so naming a run of finishers is type, pick, type, pick with the keyboard kept open.
export function findNextUnnamedBib(testData: TestData, finishes: Finish[], namedBib: number): number | null {
  const unnamed = finishes.filter((finish) => finish.bib !== namedBib && findSoldierOfFinish(testData, finish) === null)
  return (unnamed.find((finish) => finish.bib > namedBib) ?? unnamed[0])?.bib ?? null
}
