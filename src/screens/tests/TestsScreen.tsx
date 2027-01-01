import { useState } from 'react'
import { EmptyState } from '../../components/EmptyState'
import { Icon } from '../../components/Icon'
import { Sheet } from '../../components/Sheet'
import { AppMark } from '../../components/AppMark'
import { useTests } from '../../db/hooks'
import type { Test } from '../../db/schema'
import { LogoutButton } from '../../space/LogoutButton'
import { readLogin } from '../../space/login'
import { useRole } from '../../space/roleContext'
import { ClosedTestRow } from './ClosedTestRow'
import { CreateTestForm } from './CreateTestForm'
import { OpenTestCard } from './OpenTestCard'
import { TestActions } from './TestActions'

const IS_TRIAL = import.meta.env.VITE_IS_TRIAL === 'true'

export function TestsScreen() {
  const tests = useTests()
  const [openWindow, setOpenWindow] = useState<'create' | 'account' | null>(null)
  const [testWithActions, setTestWithActions] = useState<Test | null>(null)
  const openTests = tests?.filter((test) => test.status === 'open') ?? []
  const closedTests = tests?.filter((test) => test.status === 'closed') ?? []
  const isLoggedIn = readLogin() !== null
  const isStaff = useRole() === 'staff'
  const closeWindow = () => setOpenWindow(null)

  return (
    <main className="app home-screen">
      <header className="home-header">
        <span className="home-mark">
          <AppMark />
        </span>
        <h1>ניהול כש"ג</h1>
        {isLoggedIn && (
          <button
            type="button"
            className="icon-button"
            aria-label="אפשרויות הצוות"
            onClick={() => setOpenWindow('account')}
          >
            <Icon name="more" />
          </button>
        )}
      </header>
      {IS_TRIAL && (
        <p className="trial-note">
          <b>גרסת ניסיון.</b> כל מה שנרשם כאן נשאר רק בטלפון הזה ולא מגיע למבחנים האמיתיים.
        </p>
      )}
      {openTests.length > 0 && (
        <h2 className="group-heading">{openTests.length === 1 ? 'מבחן פתוח' : 'מבחנים פתוחים'}</h2>
      )}
      {tests && openTests.length === 0 && (
        <EmptyState
          icon="timer"
          message={isStaff ? 'אין מבחן פתוח. יוצרים מבחן חדש בכפתור למטה.' : 'אין מבחן פתוח כרגע.'}
        />
      )}
      {openTests.map((test) => (
        <OpenTestCard key={test.id} test={test} onShowActions={() => setTestWithActions(test)} />
      ))}
      {closedTests.length > 0 && (
        <>
          <h2 className="group-heading">מבחנים סגורים</h2>
          <ul className="row-list">
            {closedTests.map((test) => (
              <ClosedTestRow key={test.id} test={test} onShowActions={() => setTestWithActions(test)} />
            ))}
          </ul>
        </>
      )}
      {isStaff && (
        <div className="sticky-action">
          <button
            type="button"
            className={`button ${openTests.length === 0 ? 'primary' : ''}`.trim()}
            onClick={() => setOpenWindow('create')}
          >
            <Icon name="plus" size={20} />
            מבחן חדש
          </button>
        </div>
      )}
      {openWindow === 'create' && (
        <Sheet title="מבחן חדש" onClose={closeWindow}>
          <CreateTestForm />
        </Sheet>
      )}
      {openWindow === 'account' && (
        <Sheet title="הצוות" onClose={closeWindow}>
          <LogoutButton />
        </Sheet>
      )}
      {testWithActions && <TestActions test={testWithActions} onClose={() => setTestWithActions(null)} />}
    </main>
  )
}
