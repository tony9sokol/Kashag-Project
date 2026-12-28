import { useState } from 'react'
import { useTestContext } from '../../app/testContext'
import { EmptyState } from '../../components/EmptyState'
import { exportResults } from '../../export/exportResults'
import { exportSimpleResults } from '../../export/simpleExport'
import { useResultsLink } from '../../publish/useResultsLink'
import { buildSoldierReports } from '../../scoring/soldierReports'
import { CompanyFilter } from '../CompanyFilter'
import { CompanyRename } from '../CompanyRename'
import { ALL_COMPANIES } from '../teamGrouping'
import { CadetResultsCard } from './CadetResultsCard'
import { ExportButton } from './ExportButton'
import { ResultsTable } from './ResultsTable'

export function ResultsScreen() {
  const { testData, isReadOnly } = useTestContext()
  const resultsLink = useResultsLink()
  const [company, setCompany] = useState(ALL_COMPANIES)
  const reports = buildSoldierReports(testData).filter(
    (report) => company === ALL_COMPANIES || report.company === company,
  )

  return (
    <section aria-label="תוצאות">
      {resultsLink && <CadetResultsCard test={testData.test} isReadOnly={isReadOnly} link={resultsLink} />}
      <div className="export-buttons">
        <ExportButton testData={testData} label="ייצוא לאקסל" exportFile={exportResults} isPrimary />
        <ExportButton testData={testData} label="ייצוא אקסל פשוט" exportFile={exportSimpleResults} />
      </div>
      <p className="hint-text export-hint">הפשוט: רק שם, צוות, פלוגה וזמן, מהמהיר לאיטי.</p>
      <div className="roster-tools">
        <CompanyFilter teams={testData.teams} company={company} onChange={setCompany} />
        <CompanyRename testId={testData.test.id} teams={testData.teams} company={company} isReadOnly={isReadOnly} />
      </div>
      {reports.length === 0 ? (
        <EmptyState message="אין רשומים להצגה." />
      ) : (
        <ResultsTable reports={reports} test={testData.test} />
      )}
    </section>
  )
}
