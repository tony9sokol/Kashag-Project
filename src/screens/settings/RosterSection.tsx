import type { TestData } from '../../db/schema'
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
        הרשימה, הצוותים והפלוגות נטענים מקובץ אקסל או CSV בלבד. קובץ חדש מחליף את כל הרשימה. מי שנשאר ברשימה שומר את
        מספר הסיום שלו.
      </p>
      {!isReadOnly && <RosterUpload testData={testData} />}
      <RosterList soldiers={testData.soldiers} teams={testData.teams} />
    </section>
  )
}
