import { useState } from 'react'
import { useTestContext } from '../../app/testContext'
import { EmptyState } from '../../components/EmptyState'
import { Icon } from '../../components/Icon'
import { Sheet } from '../../components/Sheet'
import { exportResults } from '../../export/exportResults'
import { exportSimpleResults } from '../../export/simpleExport'
import { useCurrentTime } from '../../lib/useCurrentTime'
import { isPublished } from '../../publish/publishedResults'
import { useResultsLink } from '../../publish/useResultsLink'
import { buildSoldierReports, type SoldierReport } from '../../scoring/soldierReports'
import { CompanyFilter } from '../CompanyFilter'
import { CompanyRename } from '../CompanyRename'
import { ALL_COMPANIES, findTeamLabel, groupByTeam, listCompanies } from '../teamGrouping'
import { CadetResultsCard } from './CadetResultsCard'
import { ExportButton } from './ExportButton'
import { ResultDetails } from './ResultDetails'
import { ResultRow } from './ResultRow'
import { ResultsSummary } from './ResultsSummary'
import { matchesFilter, type ResultFilter } from './resultStatus'

const FILTERS: Array<{ value: ResultFilter; label: string }> = [
  { value: 'all', label: 'הכול' },
  { value: 'passed', label: 'עברו' },
  { value: 'failed', label: 'לא עברו' },
  { value: 'waiting', label: 'ממתינים' },
  { value: 'missing', label: 'אין זמן' },
]

export function ResultsScreen() {
  const { testData, isReadOnly } = useTestContext()
  const resultsLink = useResultsLink()
  const isShown = isPublished(testData.test, useCurrentTime(30_000))
  const [chosenCompany, setCompany] = useState(ALL_COMPANIES)
  const companies = listCompanies(testData.teams)
  // A company that was just renamed is not there to filter by any more.
  const company = companies.includes(chosenCompany) ? chosenCompany : ALL_COMPANIES
  const [filter, setFilter] = useState<ResultFilter>('all')
  const [openWindow, setOpenWindow] = useState<'export' | 'cadets' | null>(null)
  const [openSoldierId, setOpenSoldierId] = useState<string | null>(null)
  const reports = buildSoldierReports(testData)
  const ofCompany = reports.filter((report) => company === ALL_COMPANIES || report.company === company)
  const shown = ofCompany.filter((report) => matchesFilter(report, filter))
  const openReport = reports.find((report) => report.soldier.id === openSoldierId)
  const closeWindow = () => setOpenWindow(null)

  if (reports.length === 0) return <EmptyState icon="results" message="אין עדיין חיילים להצגה." />
  return (
    <section className="screen" aria-label="תוצאות">
      <ResultsSummary reports={ofCompany} />
      <div className="button-row">
        <button type="button" className="button" onClick={() => setOpenWindow('export')}>
          <Icon name="download" size={20} />
          ייצוא לאקסל
        </button>
        {resultsLink && (
          <button type="button" className="button" onClick={() => setOpenWindow('cadets')}>
            <Icon name="eye" size={20} />
            {isShown ? 'מוצג לצוערים' : 'הצגה לצוערים'}
          </button>
        )}
      </div>
      <div className="company-tools">
        {companies.length > 1 && <CompanyFilter teams={testData.teams} company={company} onChange={setCompany} />}
        <CompanyRename
          testId={testData.test.id}
          teams={testData.teams}
          company={company}
          onRenamed={setCompany}
          isReadOnly={isReadOnly}
        />
      </div>
      <div className="chip-row" role="group" aria-label="סינון">
        {FILTERS.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`chip ${filter === option.value ? 'selected' : ''}`.trim()}
            aria-pressed={filter === option.value}
            onClick={() => setFilter(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <EmptyState message="אין חיילים בסינון הזה." />
      ) : (
        <>
          <div className="result-columns" aria-hidden="true">
            <span>ריצה</span>
            <span>שכיבות</span>
            <span>משוקלל</span>
          </div>
          <ul className="group-list" aria-label="תוצאות החיילים">
            {groupByTeam(shown, (report: SoldierReport) => report.soldier.teamId).map(({ teamId, items }) => (
              <li key={teamId}>
                <h3 className="group-heading">{findTeamLabel(testData.teams, teamId) || 'בלי צוות'}</h3>
                <ul className="row-list">
                  {items.map((report) => (
                    <li key={report.soldier.id}>
                      <ResultRow
                        report={report}
                        test={testData.test}
                        onOpen={() => setOpenSoldierId(report.soldier.id)}
                      />
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </>
      )}
      {openWindow === 'export' && (
        <Sheet title="ייצוא לאקסל" onClose={closeWindow}>
          <ExportButton testData={testData} label="הקובץ המלא" exportFile={exportResults} isPrimary />
          <p className="hint-text">כל התוצאות, הציונים, הזמנים וטבלאות ההישג.</p>
          <ExportButton testData={testData} label="קובץ פשוט" exportFile={exportSimpleResults} />
          <p className="hint-text">רק שם, צוות, פלוגה וזמן, מהמהיר לאיטי.</p>
        </Sheet>
      )}
      {openWindow === 'cadets' && resultsLink && (
        <Sheet title="הצגה לצוערים" onClose={closeWindow}>
          <CadetResultsCard test={testData.test} isReadOnly={isReadOnly} link={resultsLink} />
        </Sheet>
      )}
      {openReport && (
        <ResultDetails
          report={openReport}
          teamLabel={findTeamLabel(testData.teams, openReport.soldier.teamId)}
          onClose={() => setOpenSoldierId(null)}
        />
      )}
    </section>
  )
}
