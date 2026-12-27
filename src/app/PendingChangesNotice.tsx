import { useLatePendingCount } from './useLatePendingCount'

export function PendingChangesNotice() {
  const count = useLatePendingCount()
  if (count === 0) return null
  return (
    <p className="pending-notice" role="status">
      {count === 1 ? 'שינוי אחד ממתין לשליחה' : `${count} שינויים ממתינים לשליחה`}
    </p>
  )
}
