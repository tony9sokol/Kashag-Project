import { useRef, useState } from 'react'
import { useTestContext } from '../../app/testContext'
import { EmptyState } from '../../components/EmptyState'
import type { Soldier, Team } from '../../db/schema'
import { rulesOfTest } from '../../scoring/rules/rulesOfTest'
import { pushUpsStatus } from '../../scoring/pushUps'
import { buildSoldierReports } from '../../scoring/soldierReports'
import { CombatRow } from './CombatRow'
import { CompanyRename } from '../CompanyRename'
import { COMBAT_CELLS } from './strengthCells'
import { ClosedTestNotice } from '../settings/ClosedTestNotice'
import { PushUpsRow } from './PushUpsRow'

const ALL_TEAMS = 'all'

// The strength part, usually on another day: push-ups for staff, and for combat soldiers
// the sprint, pull-ups, parallel bars or bench press, and trap bar. Pick a team, type each
// result, Enter moves to the next box.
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
  const combatOf = new Map(buildSoldierReports(testData).map((report) => [report.soldier.id, report.combat]))
  const hasCombat = shown.some((soldier) => combatOf.get(soldier.id))
  const hasStaff = shown.some((soldier) => !combatOf.get(soldier.id))
  const doneCount = shown.filter((soldier) => {
    const combat = combatOf.get(soldier.id)
    return combat
      ? COMBAT_CELLS.every(({ field }) => typeof soldier[field] === 'number')
      : pushUpsStatus(testData.test, soldier) !== 'missing'
  }).length
  // Every box in screen order, so Enter always moves to the next one.
  const cellOrder = shown.flatMap((soldier) =>
    combatOf.get(soldier.id)
      ? COMBAT_CELLS.map(({ field }) => `${soldier.id}:${field}`)
      : soldier.isPushUpsExempt
        ? []
        : [`${soldier.id}:pushUps`],
  )
  const registerInput = (key: string, input: HTMLInputElement | null) => {
    if (input) inputs.current.set(key, input)
    else inputs.current.delete(key)
  }

  function focusAfter(key: string) {
    const next = cellOrder[cellOrder.indexOf(key) + 1]
    if (next) inputs.current.get(next)?.focus()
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
          {hasStaff &&
            `מטה: שכיבות סמיכה (סף ${rules.pushUpsPassFromByGender.M} לבנים, ${rules.pushUpsPassFromByGender.F} לבנות). `}
          {hasCombat && 'לוחמים: 2×150 (למשל 53 או 105 ל־1:05), מתח, מקבילים או חזה, וטראפ בר. '}
          Enter עובר לתיבה הבאה.
        </p>
        <CompanyRename testId={testData.test.id} teams={testData.teams} isReadOnly={isReadOnly} />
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
      <ol className="finish-list strength-list" aria-label="תוצאות כוח">
        {shown.map((soldier) => {
          const combat = combatOf.get(soldier.id)
          return combat ? (
            <CombatRow
              key={soldier.id}
              soldier={soldier}
              combat={combat}
              isReadOnly={isReadOnly}
              registerInput={registerInput}
              onSaved={focusAfter}
            />
          ) : (
            <PushUpsRow
              key={soldier.id}
              test={testData.test}
              soldier={soldier}
              isReadOnly={isReadOnly}
              inputRef={(input) => registerInput(`${soldier.id}:pushUps`, input)}
              onSaved={() => focusAfter(`${soldier.id}:pushUps`)}
            />
          )
        })}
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
