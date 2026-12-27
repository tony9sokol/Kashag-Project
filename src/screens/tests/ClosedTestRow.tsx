import { Link } from 'react-router'
import { Icon } from '../../components/Icon'
import type { Test } from '../../db/schema'
import { formatDayMonthYear } from '../../lib/timeFormatting'

export function ClosedTestRow({ test, onShowActions }: { test: Test; onShowActions: () => void }) {
  return (
    <li className="closed-test">
      <Link to={`/tests/${test.id}/results`} className="row">
        <span className="row-text">
          <span className="row-title">{test.name}</span>
          <span className="detail-text number">{formatDayMonthYear(new Date(test.createdAt))}</span>
        </span>
      </Link>
      <button type="button" className="icon-button" aria-label={`אפשרויות של ${test.name}`} onClick={onShowActions}>
        <Icon name="more" />
      </button>
    </li>
  )
}
