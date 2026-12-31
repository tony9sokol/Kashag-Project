import { EmptyState } from '../../components/EmptyState'
import { LogoutButton } from '../../space/LogoutButton'
import { useRole } from '../../space/roleContext'
import { useTests } from '../../db/hooks'
import { CreateTestForm } from './CreateTestForm'
import { TestListItem } from './TestListItem'

export function TestsScreen() {
  const tests = useTests()
  const isStaff = useRole() === 'staff'
  const openTests = tests?.filter((test) => test.status === 'open') ?? []
  const closedTests = tests?.filter((test) => test.status === 'closed') ?? []

  return (
    <main className="app">
      <h1>ניהול כש"ג</h1>
      {isStaff && <CreateTestForm />}
      <h2 className="section-title">מבחנים פתוחים</h2>
      {tests && openTests.length === 0 && (
        <EmptyState message={isStaff ? 'אין מבחן פתוח. יוצרים מבחן חדש למעלה.' : 'אין מבחן פתוח כרגע.'} />
      )}
      <ul className="plain-list">
        {openTests.map((test) => (
          <TestListItem key={test.id} test={test} />
        ))}
      </ul>
      {closedTests.length > 0 && <h2 className="section-title">מבחנים סגורים</h2>}
      <ul className="plain-list">
        {closedTests.map((test) => (
          <TestListItem key={test.id} test={test} />
        ))}
      </ul>
      <LogoutButton />
    </main>
  )
}
