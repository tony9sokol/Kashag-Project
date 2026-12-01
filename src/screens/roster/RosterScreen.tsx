import { useState } from 'react'
import { useTestContext } from '../../app/testContext'
import { EmptyState } from '../../components/EmptyState'
import type { Soldier } from '../../db/schema'
import { ALL_COMPANIES, filterSoldiersByCompany } from '../teamGrouping'
import { CompanyFilter } from '../CompanyFilter'
import { RosterImportPanel } from './RosterImportPanel'
import { SoldierForm } from './SoldierForm'
import { SoldierList } from './SoldierList'

export function RosterScreen() {
  const { testData, isReadOnly } = useTestContext()
  const [editedSoldier, setEditedSoldier] = useState<Soldier | null>(null)
  const [company, setCompany] = useState(ALL_COMPANIES)
  const visibleSoldiers = filterSoldiersByCompany(testData.soldiers, testData.teams, company)

  if (testData.teams.length === 0) return <EmptyState message='קודם מוסיפים צוותים ופלוגות במסך "הגדרות".' />
  return (
    <section aria-label="רישום">
      {!isReadOnly && (
        <SoldierForm
          key={editedSoldier?.id ?? 'new'}
          testData={testData}
          editedSoldier={editedSoldier}
          onDone={() => setEditedSoldier(null)}
        />
      )}
      {!isReadOnly && <RosterImportPanel testData={testData} />}
      <CompanyFilter teams={testData.teams} company={company} onChange={setCompany} />
      <SoldierList
        soldiers={visibleSoldiers}
        teams={testData.teams}
        isReadOnly={isReadOnly}
        onEdit={setEditedSoldier}
      />
    </section>
  )
}
