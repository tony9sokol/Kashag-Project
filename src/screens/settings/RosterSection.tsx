import type { TestData } from '../../db/schema'
import { ManualSoldierForm } from './ManualSoldierForm'
import { RosterList } from './RosterList'
import { RosterUpload } from './RosterUpload'

interface RosterSectionProps {
  testData: TestData
  isReadOnly: boolean
}

export function RosterSection({ testData, isReadOnly }: RosterSectionProps) {
  return (
    <section className="card roster-section" aria-label="רשימת חיילים">
      <h2 className="section-title">רשימת חיילים</h2>
      <p className="hint-text">
        מעלים קובץ אקסל או CSV עם כל הרשימה, או מוסיפים חיילים אחד-אחד. קובץ חדש מחליף את כל הרשימה, ומי שנשאר בה שומר
        את מספר הסיום שלו.
      </p>
      {!isReadOnly && <RosterUpload testData={testData} />}
      {!isReadOnly && <ManualSoldierForm testData={testData} />}
      <RosterList
        testId={testData.test.id}
        soldiers={testData.soldiers}
        teams={testData.teams}
        waves={testData.waves}
        isReadOnly={isReadOnly}
      />
    </section>
  )
}
