import { useState } from 'react'
import type { EnteredStation, TestData } from '../../db/schema'
import { CompanyFilter } from '../CompanyFilter'
import { ALL_COMPANIES, filterSoldiersByCompany } from '../teamGrouping'

interface MissingSoldiersListProps {
  testData: TestData
  station: EnteredStation
}

export function MissingSoldiersList({ testData, station }: MissingSoldiersListProps) {
  const [company, setCompany] = useState(ALL_COMPANIES)
  const soldiersWithResult = new Set(
    testData.stationResults.filter((result) => result.station === station).map((result) => result.soldierId),
  )
  const missingSoldiers = filterSoldiersByCompany(testData.soldiers, testData.teams, company)
    .filter((soldier) => !soldiersWithResult.has(soldier.id))
    .sort((first, second) => first.name.localeCompare(second.name, 'he'))

  return (
    <section className="card" aria-label="חסרים בתחנה">
      <CompanyFilter teams={testData.teams} company={company} onChange={setCompany} />
      <p>
        <b>חסרים בתחנה: {missingSoldiers.length}</b>
      </p>
      <p className="missing-names">{missingSoldiers.map((soldier) => soldier.name).join(' · ')}</p>
    </section>
  )
}
