import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { expect, it } from 'vitest'
import { database } from '../../db/database'
import type { Soldier } from '../../db/schema'
import { createTestWithTeams, registerSoldier } from '../../testing/fixtures'
import { PushUpsRow } from './PushUpsRow'

it('fixes gender and praying from the strength row, keeping push-ups typed but not yet saved', async () => {
  const { testId, teams } = await createTestWithTeams({ א: ['1'] })
  const id = await registerSoldier(testId, teams[0], 'דנה כהן', 5)
  const test = (await database.tests.get(testId))!
  const soldier = (await database.soldiers.get(id)) as Soldier
  render(
    <PushUpsRow
      test={test}
      soldier={soldier}
      teamLabel={null}
      isReadOnly={false}
      inputRef={() => {}}
      onSaved={() => {}}
    />,
  )
  const input = screen.getByRole('textbox', { name: 'שכיבות סמיכה של דנה כהן' })
  fireEvent.change(input, { target: { value: '12' } })
  fireEvent.blur(input)
  fireEvent.click(screen.getByRole('button', { name: /להחליף לבת/ }))
  fireEvent.click(screen.getByRole('button', { name: 'דנה כהן: מתפלל/ת' }))
  await waitFor(async () =>
    expect(await database.soldiers.get(id)).toMatchObject({ gender: 'F', isPraying: true, pushUps: 12, bib: 5 }),
  )
})

it.each([
  [0, 'פטור'],
  [3, 'פטור'],
  [1, null],
  [2, null],
  [null, null],
] as const)('at כ"מ %s shows %s where the push-ups are entered', async (limitedFitnessLevel, exemptText) => {
  const { testId, teams } = await createTestWithTeams({ א: ['1'] })
  const id = await registerSoldier(testId, teams[0], 'דנה כהן', null)
  const test = (await database.tests.get(testId))!
  const soldier = { ...(await database.soldiers.get(id))!, limitedFitnessLevel } as Soldier
  render(
    <PushUpsRow
      test={test}
      soldier={soldier}
      teamLabel={null}
      isReadOnly={false}
      inputRef={() => {}}
      onSaved={() => {}}
    />,
  )
  expect(screen.queryByText('פטור')?.textContent ?? null).toBe(exemptText)
  expect(screen.queryAllByRole('textbox')).toHaveLength(exemptText ? 0 : 1)
  // The level itself exempts, so there is nothing to cancel in the menu.
  fireEvent.click(screen.getByRole('button', { name: 'אפשרויות של דנה כהן' }))
  expect(screen.queryAllByRole('button', { name: 'פטור משכיבות סמיכה' })).toHaveLength(exemptText ? 0 : 1)
})
