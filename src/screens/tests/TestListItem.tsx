import { Link } from 'react-router'
import { ConfirmButton } from '../../components/ConfirmButton'
import type { Test } from '../../db/schema'
import { closeTest, deleteTest, reopenTest } from '../../db/testsRepository'
import { useRole } from '../../space/roleContext'
import { formatDayMonthYear } from '../../lib/timeFormatting'

export function TestListItem({ test }: { test: Test }) {
  const isStaff = useRole() === 'staff'
  return (
    <li className="card test-item">
      <Link to={`/tests/${test.id}`} className="test-link">
        <b>{test.name}</b>
        <span className="hint-text">{formatDayMonthYear(new Date(test.createdAt))}</span>
      </Link>
      {!isStaff ? null : test.status === 'open' ? (
        <ConfirmButton
          label="סגירה"
          confirmationLabel="לסגור?"
          onConfirm={() => void closeTest(test.id)}
          className="small-button"
        />
      ) : (
        // Only a closed test can be deleted, so an open one is never one tap pair away from gone.
        <div className="test-item-actions">
          <button type="button" className="small-button" onClick={() => void reopenTest(test.id)}>
            פתיחה מחדש
          </button>
          <ConfirmButton
            label="מחיקה"
            confirmationLabel="למחוק לתמיד?"
            ariaLabel={`מחיקת ${test.name}`}
            onConfirm={() => void deleteTest(test.id)}
            className="small-button danger"
          />
        </div>
      )}
    </li>
  )
}
