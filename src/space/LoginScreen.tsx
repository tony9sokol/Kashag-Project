import { useState, type FormEvent } from 'react'
import { AppMark } from '../components/AppMark'
import { Icon } from '../components/Icon'
import { describePasswordProblem, hasUnsentStaffChanges, normalizePassword, type Login } from './login'

interface LoginScreenProps {
  // The team and role a password opens, or null when there is no such password.
  findLogin: (password: string) => Promise<Login | null>
  onLogin: (login: Login) => void
  // The phone was logged in and its password stopped working.
  wasReplaced?: boolean
}

export function LoginScreen({ findLogin, onLogin, wasReplaced = false }: LoginScreenProps) {
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isChecking, setIsChecking] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const password = normalizePassword(text)
    const problem = describePasswordProblem(password)
    if (problem) {
      setError(problem)
      return
    }
    setIsChecking(true)
    setError(null)
    try {
      const login = await findLogin(password)
      if (!login) setError('הסיסמה לא נכונה')
      else if (login.role === 'commander' && hasUnsentStaffChanges(login.space))
        setError('בטלפון הזה יש שינויים של המדא״גיות שעוד לא נשלחו. נכנסים קודם עם הסיסמה שלהן.')
      else onLogin(login)
    } catch {
      setError('אין חיבור לשרת. בכניסה הראשונה צריך אינטרנט.')
    } finally {
      setIsChecking(false)
    }
  }

  return (
    <main className="app login-screen">
      <span className="login-mark">
        <AppMark />
      </span>
      <h1>ניהול כש"ג</h1>
      {wasReplaced && (
        <div className="card notice-card" role="status">
          <Icon name="lock" />
          <div>
            <b>הסיסמה הוחלפה</b>
            <p className="hint-text">נכנסים עם הסיסמה החדשה. מה שהוזן בטלפון הזה שמור, ויישלח אחרי הכניסה.</p>
          </div>
        </div>
      )}
      <form className="form" onSubmit={(event) => void handleSubmit(event)}>
        <label htmlFor="password">סיסמה</label>
        <input
          id="password"
          value={text}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          onChange={(event) => setText(event.target.value)}
        />
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="button primary" disabled={isChecking || text.trim() === ''}>
          {isChecking ? 'בודקים…' : 'כניסה'}
        </button>
      </form>
      <p className="hint-text login-note">למדא״גיות ולמפק״צים יש סיסמאות שונות.</p>
    </main>
  )
}
