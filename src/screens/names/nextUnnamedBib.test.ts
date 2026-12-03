import { describe, expect, it } from 'vitest'
import type { Finish, Soldier, TestData } from '../../db/schema'
import { findNextUnnamedBib } from './nextUnnamedBib'

function finishOf(bib: number): Finish {
  return { id: `f${bib}`, testId: 'test', bib, finishedAt: bib, deviceId: 'd', deletedAt: null }
}

function testDataWithNamedBibs(bibs: number[]): TestData {
  const soldiers = bibs.map((bib) => ({ id: `s${bib}`, bib }) as Soldier)
  return { soldiers } as TestData
}

const finishes = [1, 2, 3, 4, 5].map(finishOf)

describe('findNextUnnamedBib', () => {
  it('goes to the next number without a name after the one just named', () => {
    expect(findNextUnnamedBib(testDataWithNamedBibs([2, 3]), finishes, 1)).toBe(4)
  })

  it('wraps around to an earlier number without a name', () => {
    expect(findNextUnnamedBib(testDataWithNamedBibs([1, 4]), finishes, 5)).toBe(2)
  })

  it('has nothing to open when every other number has a name', () => {
    expect(findNextUnnamedBib(testDataWithNamedBibs([1, 2, 3, 4]), finishes, 5)).toBeNull()
  })
})
