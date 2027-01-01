import { Link } from 'react-router'
import { Icon } from '../components/Icon'
import type { TestData } from '../db/schema'
import { TestStatusLine } from '../screens/TestStatusLine'
import { useRole } from '../space/roleContext'
import { PendingChangesNotice } from './PendingChangesNotice'
import { SyncButton } from './SyncButton'
import { TestMenu } from './TestMenu'
import { useLatePendingCount } from './useLatePendingCount'

export function TestHeader({ testData }: { testData: TestData }) {
  const isStaff = useRole() === 'staff'
  const hasLateChanges = useLatePendingCount() > 0
  return (
    <header className="test-header">
      <Link to="/" className="icon-button" aria-label="כל המבחנים">
        <Icon name="back" />
      </Link>
      <div className="test-header-text">
        <h1>{testData.test.name}</h1>
        {/* Unsent changes take the status line's place, so nothing on the screen moves. */}
        {!hasLateChanges && <TestStatusLine testData={testData} />}
        <PendingChangesNotice />
      </div>
      <SyncButton />
      {isStaff && <TestMenu testData={testData} />}
    </header>
  )
}
