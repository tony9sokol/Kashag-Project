import { useState } from 'react'
import { EmptyState } from '../../components/EmptyState'
import type { Team, TestData } from '../../db/schema'
import { listCompanies } from '../teamGrouping'
import { TeamForm } from './TeamForm'
import { TeamRow } from './TeamRow'

interface TeamsEditorProps {
  testData: TestData
  isReadOnly: boolean
}

export function TeamsEditor({ testData, isReadOnly }: TeamsEditorProps) {
  const [editedTeam, setEditedTeam] = useState<Team | null>(null)
  const companies = listCompanies(testData.teams)

  return (
    <section className="card" aria-label="צוותים">
      <h2 className="section-title">צוותים ופלוגות</h2>
      {!isReadOnly && (
        <TeamForm
          key={editedTeam?.id ?? 'new'}
          testId={testData.test.id}
          editedTeam={editedTeam}
          companies={companies}
          onDone={() => setEditedTeam(null)}
        />
      )}
      {testData.teams.length === 0 && <EmptyState message="אין צוותים עדיין. מוסיפים צוות ופלוגה." />}
      <ul className="plain-list">
        {sortTeams(testData.teams).map((team) => (
          <TeamRow key={team.id} team={team} isReadOnly={isReadOnly} onEdit={() => setEditedTeam(team)} />
        ))}
      </ul>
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
