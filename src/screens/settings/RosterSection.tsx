import { useState } from 'react'
import { EmptyState } from '../../components/EmptyState'
import { Icon } from '../../components/Icon'
import { Sheet } from '../../components/Sheet'
import type { TestData } from '../../db/schema'
import { ManualSoldierForm } from './ManualSoldierForm'
import { RosterList } from './RosterList'
import { RosterUpload } from './RosterUpload'
import { TestStageRow } from './TestStageRow'

interface RosterSectionProps {
  testData: TestData
  isReadOnly: boolean
}

export function RosterSection({ testData, isReadOnly }: RosterSectionProps) {
  const [openWindow, setOpenWindow] = useState<'add' | 'upload' | null>(null)
  const closeWindow = () => setOpenWindow(null)
  const isEmpty = testData.soldiers.length === 0
  const addButton = (
    <button type="button" className="button" onClick={() => setOpenWindow('add')}>
      <Icon name="plus" size={20} />
      הוספת חייל
    </button>
  )

  return (
    <>
      {isEmpty && (
        <EmptyState icon="soldiers" message="אין עדיין רשימה.">
          {!isReadOnly && (
            <div className="empty-roster">
              <p className="hint-text">מעלים קובץ אקסל או CSV עם כל הרשימה, או מוסיפים חיילים אחד אחד.</p>
              <RosterUpload testData={testData} onReplaced={closeWindow} />
              {addButton}
            </div>
          )}
        </EmptyState>
      )}
      {!isEmpty && !isReadOnly && (
        <div className="button-row">
          {addButton}
          <button type="button" className="button" onClick={() => setOpenWindow('upload')}>
            <Icon name="upload" size={20} />
            רשימה מקובץ
          </button>
        </div>
      )}
      <TestStageRow test={testData.test} isReadOnly={isReadOnly} />
      {!isEmpty && (
        <RosterList
          testId={testData.test.id}
          soldiers={testData.soldiers}
          teams={testData.teams}
          waves={testData.waves}
          isReadOnly={isReadOnly}
        />
      )}
      {openWindow === 'add' && !isReadOnly && <ManualSoldierForm testData={testData} onClose={closeWindow} />}
      {openWindow === 'upload' && !isReadOnly && (
        <Sheet title="רשימה מקובץ" onClose={closeWindow}>
          <p className="hint-text">
            קובץ חדש מחליף את כל הרשימה. מי שנשאר בה שומר את מספר הסיום שלו, ולפני ההחלפה רואים מה ישתנה.
          </p>
          <RosterUpload testData={testData} onReplaced={closeWindow} />
        </Sheet>
      )}
    </>
  )
}
