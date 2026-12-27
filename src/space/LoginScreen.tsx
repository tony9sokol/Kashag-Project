import { useState, type FormEvent } from 'react'
import { AppMark } from '../components/AppMark'
import { describeSpaceCodeProblem, normalizeSpaceCode } from './spaceCode'

interface LoginScreenProps {
  checkSpace: (spaceCode: string) => Promise<boolean>
  onLogin: (spaceCode: string) => void
}

export function LoginScreen({ checkSpace, onLogin }: LoginScreenProps) {
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isChecking, setIsChecking] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const spaceCode = normalizeSpaceCode(text)
    const problem = describeSpaceCodeProblem(spaceCode)
    if (problem) {
      setError(problem)
      return
    }
    setIsChecking(true)
    setError(null)
    try {
      if (await checkSpace(spaceCode)) onLogin(spaceCode)
      else setError('הקוד לא נכון')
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
      <form className="form" onSubmit={(event) => void handleSubmit(event)}>
        <label htmlFor="space-code">קוד צוות</label>
        <input
          id="space-code"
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
      <p className="hint-text login-note">כל מי שמקבל את הקוד רואה ועורך את אותם מבחנים מכל טלפון.</p>
    </main>
  )
}
