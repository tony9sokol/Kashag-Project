import { useRef, useState } from 'react'
import { useTestContext } from '../../app/testContext'
import { EmptyState } from '../../components/EmptyState'
import type { Soldier, Team } from '../../db/schema'
import { rulesOfTest } from '../../scoring/rules/rulesOfTest'
import { pushUpsStatus } from '../../scoring/pushUps'
import { ClosedTestNotice } from '../settings/ClosedTestNotice'
import { PushUpsRow } from './PushUpsRow'

const ALL_TEAMS = 'all'

// Push-ups, usually on another day: pick a team, type each count, Enter moves to the next.
export function StrengthScreen() {
  const { testData, isReadOnly } = useTestContext()
  const [teamId, setTeamId] = useState(ALL_TEAMS)
  const inputs = useRef(new Map<string, HTMLInputElement>())
  const rules = rulesOfTest(testData.test)

  if (testData.soldiers.length === 0)
    return <EmptyState message='אין עדיין רשימת חיילים. מוסיפים אותה במסך "הגדרות".' />

  const teams = sortTeams(testData.teams.filter((team) => testData.soldiers.some((s) => s.teamId === team.id)))
  const shown = testData.soldiers
    .filter((soldier) => teamId === ALL_TEAMS || soldier.teamId === teamId)
    .sort(compareByTeamThenName(teams))
  const doneCount = shown.filter((soldier) => pushUpsStatus(testData.test, soldier) !== 'missing').length

  function focusAfter(soldier: Soldier) {
    const index = shown.findIndex((other) => other.id === soldier.id)
    const next = shown.slice(index + 1).find((other) => !other.isPushUpsExempt)
    if (next) inputs.current.get(next.id)?.focus()
    else (document.activeElement as HTMLElement | null)?.blur()
  }

  return (
    <section aria-label="כוח">
      {isReadOnly && <ClosedTestNotice testId={testData.test.id} />}
      <div className="card strength-intro">
        <div className="strength-progress">
          <b>
            {doneCount}/{shown.length}
          </b>
          <span>הוזנו</span>
        </div>
        <p className="section-hint">
          מקלידים כמה שכיבות סמיכה כל אחד עשה, ו־Enter עובר לבא. סף מעבר: {rules.pushUpsPassFromByGender.M} לבנים,{' '}
          {rules.pushUpsPassFromByGender.F} לבנות.
        </p>
      </div>
      {teams.length > 1 && (
        <div className="chip-list strength-teams" role="group" aria-label="צוות">
          <button
            type="button"
            className={`chip ${teamId === ALL_TEAMS ? 'selected' : ''}`.trim()}
            aria-pressed={teamId === ALL_TEAMS}
            onClick={() => setTeamId(ALL_TEAMS)}
          >
            כולם
          </button>
          {teams.map((team) => (
            <button
              key={team.id}
              type="button"
              className={`chip ${teamId === team.id ? 'selected' : ''}`.trim()}
              aria-pressed={teamId === team.id}
              onClick={() => setTeamId(team.id)}
            >
              {describeTeam(team, teams)}
            </button>
          ))}
        </div>
      )}
      <ol className="finish-list strength-list" aria-label="שכיבות סמיכה">
        {shown.map((soldier) => (
          <PushUpsRow
            key={soldier.id}
            test={testData.test}
            soldier={soldier}
            isReadOnly={isReadOnly}
            inputRef={(input) => {
              if (input) inputs.current.set(soldier.id, input)
              else inputs.current.delete(soldier.id)
            }}
            onSaved={() => focusAfter(soldier)}
          />
        ))}
      </ol>
    </section>
  )
}

function sortTeams(teams: Team[]): Team[] {
  return [...teams].sort(
    (first, second) =>
      first.company.localeCompare(second.company, 'he') ||
      first.name.localeCompare(second.name, 'he', { numeric: true }),
  )
}

function describeTeam(team: Team, teams: Team[]): string {
  const companies = new Set(teams.map((other) => other.company))
  return companies.size > 1 ? `${team.company} · ${team.name}` : `צוות ${team.name}`
}

function compareByTeamThenName(teams: Team[]) {
  const order = new Map(teams.map((team, index) => [team.id, index]))
  return (first: Soldier, second: Soldier) =>
    (order.get(first.teamId) ?? 0) - (order.get(second.teamId) ?? 0) || first.name.localeCompare(second.name, 'he')
}
