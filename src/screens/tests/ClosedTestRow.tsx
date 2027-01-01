import { Link } from 'react-router'
import { Icon } from '../../components/Icon'
import type { Test } from '../../db/schema'
import { formatDayMonthYear } from '../../lib/timeFormatting'
import { useRole } from '../../space/roleContext'

export function ClosedTestRow({ test, onShowActions }: { test: Test; onShowActions: () => void }) {
  const isStaff = useRole() === 'staff'
  return (
    <li className="closed-test">
      <Link to={`/tests/${test.id}/${isStaff ? 'results' : 'scores'}`} className="row">
        <span className="row-text">
          <span className="row-title">{test.name}</span>
          <span className="detail-text number">{formatDayMonthYear(new Date(test.createdAt))}</span>
        </span>
      </Link>
      {isStaff && (
        <button type="button" className="icon-button" aria-label={`אפשרויות של ${test.name}`} onClick={onShowActions}>
          <Icon name="more" />
        </button>
      )}
    </li>
  )
}
