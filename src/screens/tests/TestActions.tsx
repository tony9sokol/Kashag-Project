import { ConfirmButton } from '../../components/ConfirmButton'
import { Sheet } from '../../components/Sheet'
import type { Test } from '../../db/schema'
import { closeTest, deleteTest, reopenTest } from '../../db/testsRepository'

// Only a closed test can be deleted, so an open one is never one window away from gone.
export function TestActions({ test, onClose }: { test: Test; onClose: () => void }) {
  function run(action: (testId: string) => Promise<void>) {
    onClose()
    void action(test.id)
  }

  if (test.status === 'open')
    return (
      <Sheet title={test.name} onClose={onClose}>
        <ConfirmButton label="סגירת המבחן" confirmationLabel="לחיצה נוספת לסגירה" onConfirm={() => run(closeTest)} />
        <p className="hint-text">מבחן סגור נעול לעריכה. התוצאות נשארות, ואפשר לפתוח אותו מחדש בכל רגע.</p>
      </Sheet>
    )
  return (
    <Sheet title={test.name} onClose={onClose}>
      <button type="button" className="button" onClick={() => run(reopenTest)}>
        פתיחה מחדש
      </button>
      <ConfirmButton label="מחיקת המבחן" confirmationLabel="למחוק לתמיד?" onConfirm={() => run(deleteTest)} isDanger />
      <p className="hint-text">מחיקה מוחקת לתמיד את הרשימה, הזמנים והתוצאות של המבחן, מכל הטלפונים של הצוות.</p>
    </Sheet>
  )
}
