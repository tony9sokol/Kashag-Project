import { GRADE_LABELS, type Grade } from '../scoring/types'

export function GradeBadge({ grade }: { grade: Grade }) {
  return (
    <span className={`grade-badge grade-${grade}`} role="status">
      {GRADE_LABELS[grade]}
    </span>
  )
}
