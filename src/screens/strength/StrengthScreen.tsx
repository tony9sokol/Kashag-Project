import { useRef, useState } from 'react'
import { useTestContext } from '../../app/testContext'
import { EmptyState } from '../../components/EmptyState'
import { Icon } from '../../components/Icon'
import { ProgressBar } from '../../components/ProgressBar'
import { Sheet } from '../../components/Sheet'
import type { Soldier, Team } from '../../db/schema'
import { rulesOfTest } from '../../scoring/rules/rulesOfTest'
import { pushUpsStatus } from '../../scoring/pushUps'
import { buildSoldierReports } from '../../scoring/soldierReports'
import { CompanyRename } from '../CompanyRename'
import { CombatRow } from './CombatRow'
import { COMBAT_CELLS } from './strengthCells'
import { ClosedTestNotice } from '../settings/ClosedTestNotice'
import { findTeamLabel } from '../teamGrouping'
import { PushUpsRow } from './PushUpsRow'

const ALL_TEAMS = 'all'

// The strength part, usually on another day: push-ups for staff, and for combat soldiers
// the sprint, pull-ups, parallel bars or bench press, and trap bar. Pick a team, type each
// result, Enter moves to the next box.
export function StrengthScreen() {
  const { testData, isReadOnly } = useTestContext()
  const [teamId, setTeamId] = useState(ALL_TEAMS)
  const [isHelpOpen, setIsHelpOpen] = useState(false)
  const inputs = useRef(new Map<string, HTMLInputElement>())
  const rules = rulesOfTest(testData.test)

  if (testData.soldiers.length === 0)
    return <EmptyState icon="strength" message="אין עדיין רשימת חיילים. מוסיפים אותה במסך ״חיילים״." />

  const teams = sortTeams(testData.teams.filter((team) => testData.soldiers.some((s) => s.teamId === team.id)))
  const shown = testData.soldiers
    .filter((soldier) => teamId === ALL_TEAMS || soldier.teamId === teamId)
    .sort(compareByTeamThenName(teams))
  const combatOf = new Map(buildSoldierReports(testData).map((report) => [report.soldier.id, report.combat]))
  const staff = shown.filter((soldier) => !combatOf.get(soldier.id))
  const fighters = shown.filter((soldier) => combatOf.get(soldier.id))
  const doneCount = shown.filter((soldier) => {
    const combat = combatOf.get(soldier.id)
    return combat
      ? COMBAT_CELLS.every(({ field }) => typeof soldier[field] === 'number')
      : pushUpsStatus(testData.test, soldier) !== 'missing'
  }).length
  // Every box in screen order, so Enter always moves to the next one.
  const cellOrder = [
    ...staff.filter((soldier) => !soldier.isPushUpsExempt).map((soldier) => `${soldier.id}:pushUps`),
    ...fighters.flatMap((soldier) => COMBAT_CELLS.map(({ field }) => `${soldier.id}:${field}`)),
  ]
  const registerInput = (key: string, input: HTMLInputElement | null) => {
    if (input) inputs.current.set(key, input)
    else inputs.current.delete(key)
  }

  function focusAfter(key: string) {
    const next = cellOrder[cellOrder.indexOf(key) + 1]
    if (next) inputs.current.get(next)?.focus()
    else (document.activeElement as HTMLElement | null)?.blur()
  }

  const labelOf = (soldier: Soldier) => (teamId === ALL_TEAMS ? findTeamLabel(teams, soldier.teamId) : null)

  return (
    <section className="screen" aria-label="כוח">
      {isReadOnly && <ClosedTestNotice testId={testData.test.id} />}
      <div className="strength-progress">
        <div className="title-row">
          <span className="hint-text">
            {doneCount} מתוך {shown.length} הוזנו
          </span>
          <CompanyRename testId={testData.test.id} teams={testData.teams} isReadOnly={isReadOnly} />
        </div>
        <ProgressBar done={doneCount} total={shown.length} />
      </div>
      {teams.length > 1 && (
        <div className="chip-row" role="group" aria-label="צוות">
          <TeamChip isSelected={teamId === ALL_TEAMS} onSelect={() => setTeamId(ALL_TEAMS)} label="כולם" />
          {teams.map((team) => (
            <TeamChip
              key={team.id}
              isSelected={teamId === team.id}
              onSelect={() => setTeamId(team.id)}
              label={describeTeam(team, teams)}
            />
          ))}
        </div>
      )}
      {staff.length > 0 && (
        <div className="strength-group">
          <GroupHeading title="מטה · שכיבות סמיכה" onHelp={() => setIsHelpOpen(true)} />
          <ol className="row-list" aria-label="שכיבות סמיכה">
            {staff.map((soldier) => (
              <PushUpsRow
                key={soldier.id}
                test={testData.test}
                soldier={soldier}
                teamLabel={labelOf(soldier)}
                isReadOnly={isReadOnly}
                inputRef={(input) => registerInput(`${soldier.id}:pushUps`, input)}
                onSaved={() => focusAfter(`${soldier.id}:pushUps`)}
              />
            ))}
          </ol>
        </div>
      )}
      {fighters.length > 0 && (
        <div className="strength-group">
          <GroupHeading title="לוחמים · 4 תרגילים" onHelp={() => setIsHelpOpen(true)} />
          <ol className="row-list" aria-label="תרגילי לוחמים">
            {fighters.map((soldier) => (
              <CombatRow
                key={soldier.id}
                soldier={soldier}
                combat={combatOf.get(soldier.id)!}
                teamLabel={labelOf(soldier)}
                isReadOnly={isReadOnly}
                registerInput={registerInput}
                onSaved={focusAfter}
              />
            ))}
          </ol>
        </div>
      )}
      {isHelpOpen && (
        <Sheet title="ספים והזנה" onClose={() => setIsHelpOpen(false)}>
          {staff.length > 0 && (
            <p>
              <b>מטה:</b> סף שכיבות הסמיכה הוא {rules.pushUpsPassFromByGender.M} לבנים ו-
              {rules.pushUpsPassFromByGender.F} לבנות.
            </p>
          )}
          {fighters.length > 0 && (
            <p>
              <b>לוחמים:</b> 2×150, מתח, מקבילים או לחיצת חזה, וטראפ בר. הסף של כל מסלול כתוב ליד השם. זמן ה-2×150 מוקלד
              בספרות: 53 הוא 0:53, ו-105 הוא 1:05.
            </p>
          )}
          <p>
            <b>הזנה מהירה:</b> Enter במקלדת שומר ועובר לתיבה הבאה.
          </p>
        </Sheet>
      )}
    </section>
  )
}

function GroupHeading({ title, onHelp }: { title: string; onHelp: () => void }) {
  return (
    <div className="group-heading">
      <h2>{title}</h2>
      <button type="button" className="help-button" onClick={onHelp}>
        <Icon name="help" size={18} />
        ספים
      </button>
    </div>
  )
}

function TeamChip({ isSelected, onSelect, label }: { isSelected: boolean; onSelect: () => void; label: string }) {
  return (
    <button
      type="button"
      className={`chip ${isSelected ? 'selected' : ''}`.trim()}
      aria-pressed={isSelected}
      onClick={onSelect}
    >
      {label}
    </button>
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
