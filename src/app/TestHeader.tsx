import { Link } from 'react-router'
import type { Test } from '../db/schema'
import { PendingChangesNotice } from './PendingChangesNotice'

export function TestHeader({ test }: { test: Test }) {
  return (
    <header className="test-header">
      <Link to="/" className="link-button">
        כל המבחנים
      </Link>
      <h1>{test.name}</h1>
      {test.status === 'closed' && <span className="badge">סגור לעריכה</span>}
      <PendingChangesNotice />
    </header>
  )
}
