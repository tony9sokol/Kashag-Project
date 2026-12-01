import { useState } from 'react'
import { useTestContext } from '../../app/testContext'
import { EmptyState } from '../../components/EmptyState'
import { buildSoldierReports } from '../../scoring/soldierReports'
import { CompanyFilter } from '../CompanyFilter'
import { ALL_COMPANIES } from '../teamGrouping'
import { ExportButton } from './ExportButton'
import { ResultsTable } from './ResultsTable'

export function ResultsScreen() {
  const { testData, isReadOnly } = useTestContext()
  const [company, setCompany] = useState(ALL_COMPANIES)
  const reports = buildSoldierReports(testData).filter(
    (report) => company === ALL_COMPANIES || report.company === company,
  )

  return (
    <section aria-label="תוצאות">
      <ExportButton testData={testData} />
      <CompanyFilter teams={testData.teams} company={company} onChange={setCompany} />
      {reports.length === 0 ? (
        <EmptyState message="אין רשומים להצגה." />
      ) : (
        <ResultsTable test={testData.test} reports={reports} isReadOnly={isReadOnly} />
      )}
    </section>
  )
}
