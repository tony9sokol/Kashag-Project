import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { spaceDatabaseName } from '../db/database'
import { createOutbox, outboxKeyFor } from '../sync/outbox'
import { endLogin, saveLogin, type Login } from './login'
import { LoginScreen } from './LoginScreen'

const STAFF: Login = { space: 'team', role: 'staff', password: 'staff-pass' }
const COMMANDER: Login = { space: 'team', role: 'commander', password: 'commander-pass' }

function renderLogin(findLogin: (password: string) => Promise<Login | null>, wasReplaced = false) {
  const onLogin = vi.fn()
  render(<LoginScreen findLogin={findLogin} onLogin={onLogin} wasReplaced={wasReplaced} />)
  return { onLogin }
}

function submit(text: string) {
  fireEvent.change(screen.getByLabelText('סיסמה'), { target: { value: text } })
  fireEvent.click(screen.getByRole('button', { name: 'כניסה' }))
}

function leaveUnsentChange() {
  createOutbox(localStorage, outboxKeyFor(spaceDatabaseName('team'))).put([
    { table: 'soldiers', id: 's', value: { id: 's', name: 'דנה' } },
  ])
}

describe('LoginScreen', () => {
  it('logs in with the role of the password, ignoring case and spaces', async () => {
    const { onLogin } = renderLogin(async (password) => (password === 'commander-pass' ? COMMANDER : null))
    submit('  Commander-Pass ')
    await vi.waitFor(() => expect(onLogin).toHaveBeenCalledWith(COMMANDER))
  })

  it('says the password is wrong when the server does not know it', async () => {
    const { onLogin } = renderLogin(async () => null)
    submit('wrong-pass')
    expect(await screen.findByRole('alert')).toHaveTextContent('הסיסמה לא נכונה')
    expect(onLogin).not.toHaveBeenCalled()
  })

  it('explains that the first login needs internet when the server cannot be reached', async () => {
    renderLogin(async () => {
      throw new Error('offline')
    })
    submit('staff-pass')
    expect(await screen.findByRole('alert')).toHaveTextContent('בכניסה הראשונה צריך אינטרנט')
  })

  it('rejects a password that cannot exist without asking the server', async () => {
    const findLogin = vi.fn(async () => STAFF)
    renderLogin(findLogin)
    submit('a/b/c')
    expect(await screen.findByRole('alert')).toHaveTextContent('/')
    expect(findLogin).not.toHaveBeenCalled()
  })

  it('says the password was replaced and that nothing was lost', () => {
    renderLogin(async () => null, true)
    expect(screen.getByRole('status')).toHaveTextContent('הסיסמה הוחלפה')
  })

  it('does not let a commander in over unsent staff changes, but lets the staff in', async () => {
    saveLogin(STAFF)
    leaveUnsentChange()
    endLogin({ wasReplaced: true })
    const { onLogin } = renderLogin(async (password) => (password === 'staff-pass' ? STAFF : COMMANDER))
    submit('commander-pass')
    expect(await screen.findByRole('alert')).toHaveTextContent('שעוד לא נשלחו')
    expect(onLogin).not.toHaveBeenCalled()
    submit('staff-pass')
    await vi.waitFor(() => expect(onLogin).toHaveBeenCalledWith(STAFF))
  })

  it('lets a commander back in over their own unsent changes', async () => {
    saveLogin(COMMANDER)
    leaveUnsentChange()
    endLogin({ wasReplaced: true })
    const { onLogin } = renderLogin(async () => COMMANDER)
    submit('commander-pass')
    await vi.waitFor(() => expect(onLogin).toHaveBeenCalled())
  })
})
