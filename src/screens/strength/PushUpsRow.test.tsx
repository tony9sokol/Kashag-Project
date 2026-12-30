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
