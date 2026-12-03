import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Soldier, TestData } from '../../db/schema'
import { buildRosterPreview, type RosterPreview as RosterPreviewData } from '../../import/validateRosterRows'
import { RosterPreview } from './RosterPreview'

const team = { id: 'team-1', testId: 'test', name: '1', company: 'א' }
const dana: Soldier = {
  id: 'dana',
  testId: 'test',
  bib: 4,
  name: 'דנה כהן',
  teamId: team.id,
  gender: 'F',
  isPraying: false,
  limitedFitnessLevel: null,
  updatedAt: 1,
}

function previewOf(names: string[]): RosterPreviewData {
  return buildRosterPreview([
    ['שם מלא', 'צוות', 'פלוגה', 'מין', 'מתפלל', 'כ"מ'],
    ...names.map((name) => [name, '1', 'א', 'בת', '', '']),
  ])
}

function testDataWith(soldiers: Soldier[]): TestData {
  return { teams: soldiers.length > 0 ? [team] : [], soldiers } as unknown as TestData
}

function renderPreview(names: string[], soldiers: Soldier[]) {
  const onReplace = vi.fn()
  render(
    <RosterPreview
      preview={previewOf(names)}
      testData={testDataWith(soldiers)}
      onReplace={onReplace}
      onCancel={vi.fn()}
    />,
  )
  return onReplace
}

describe('RosterPreview', () => {
  it('loads a first list with one tap', () => {
    const onReplace = renderPreview(['דנה כהן'], [])
    fireEvent.click(screen.getByRole('button', { name: 'טעינת הרשימה' }))
    expect(onReplace).toHaveBeenCalledOnce()
  })

  it('updates a list that removes nobody with one tap', () => {
    const onReplace = renderPreview(['דנה כהן', 'אורי לוי'], [dana])
    fireEvent.click(screen.getByRole('button', { name: 'עדכון הרשימה' }))
    expect(onReplace).toHaveBeenCalledOnce()
  })

  it('asks again before a list that removes soldiers', () => {
    const onReplace = renderPreview(['אורי לוי'], [dana])
    fireEvent.click(screen.getByRole('button', { name: 'החלפת הרשימה' }))
    expect(onReplace).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'להחליף? 1 יוסרו' }))
    expect(onReplace).toHaveBeenCalledOnce()
  })
})
