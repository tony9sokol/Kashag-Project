import { useState } from 'react'
import { useTestContext } from '../../app/testContext'
import { EmptyState } from '../../components/EmptyState'
import { SegmentedControl } from '../../components/SegmentedControl'
import type { EnteredStation } from '../../db/schema'
import { readStoredValue, writeStoredValue } from '../../lib/storage'
import { ENTERED_STATIONS_BY_KIND, STATION_LABELS } from '../../scoring/types'
import { MissingSoldiersList } from './MissingSoldiersList'
import { StationEntryForm } from './StationEntryForm'

const SELECTED_STATION_STORAGE_KEY = 'runTimer.station'

export function StationScreen() {
  const { testData, isReadOnly } = useTestContext()
  const stations = ENTERED_STATIONS_BY_KIND[testData.test.kind]
  const [station, setStation] = useState<EnteredStation>(() => loadSelectedStation(stations))
  const [recentNames, setRecentNames] = useState<string[]>([])

  function handleStationChange(nextStation: EnteredStation) {
    setStation(nextStation)
    writeStoredValue(SELECTED_STATION_STORAGE_KEY, nextStation)
  }

  if (testData.soldiers.length === 0) return <EmptyState message='עוד אין רשומים. רושמים חיילים במסך "רישום".' />
  return (
    <section aria-label="תחנה">
      {stations.length > 1 && (
        <SegmentedControl
          label="תחנה"
          options={stations.map((value) => ({ value, label: STATION_LABELS[value] }))}
          value={station}
          onChange={handleStationChange}
        />
      )}
      <h2 className="section-title">{STATION_LABELS[station]}</h2>
      {!isReadOnly && (
        <StationEntryForm
          testData={testData}
          station={station}
          onSaved={(name) => setRecentNames((names) => [name, ...names].slice(0, 5))}
        />
      )}
      {recentNames.length > 0 && <p className="hint-text">נשמרו לאחרונה: {recentNames.join(', ')}</p>}
      <MissingSoldiersList testData={testData} station={station} />
    </section>
  )
}

function loadSelectedStation(stations: EnteredStation[]): EnteredStation {
  const storedStation = readStoredValue(SELECTED_STATION_STORAGE_KEY)
  return stations.find((station) => station === storedStation) ?? stations[0]
}
