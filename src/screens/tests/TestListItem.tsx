import { Link } from 'react-router'
import { ConfirmButton } from '../../components/ConfirmButton'
import type { Test } from '../../db/schema'
import { closeTest, reopenTest } from '../../db/testsRepository'
import { formatDayMonthYear } from '../../lib/timeFormatting'

export function TestListItem({ test }: { test: Test }) {
  return (
    <li className="card test-item">
      <Link to={`/tests/${test.id}`} className="test-link">
        <b>{test.name}</b>
        <span className="hint-text">{formatDayMonthYear(new Date(test.createdAt))}</span>
      </Link>
      {test.status === 'open' ? (
        <ConfirmButton
          label="סגירה"
          confirmationLabel="לסגור?"
          onConfirm={() => void closeTest(test.id)}
          className="small-button"
        />
      ) : (
        <button type="button" className="small-button" onClick={() => void reopenTest(test.id)}>
          פתיחה מחדש
        </button>
      )}
    </li>
  )
}
