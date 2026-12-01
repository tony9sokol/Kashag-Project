import { Link } from 'react-router'
import { EmptyState } from '../components/EmptyState'

export function MissingTest() {
  return (
    <main className="app">
      <EmptyState message="המבחן לא נמצא בטלפון הזה." />
      <Link to="/" className="wide-button">
        חזרה לרשימת המבחנים
      </Link>
    </main>
  )
}
