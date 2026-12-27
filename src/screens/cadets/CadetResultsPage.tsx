import { useEffect, useState, type FormEvent } from 'react'
import { AppMark } from '../../components/AppMark'
import { formatDayMonthYear } from '../../lib/timeFormatting'
import { findCadetResults, isPublished, type CadetResult, type PublishedTest } from '../../publish/publishedResults'
import { CadetResultCard } from './CadetResultCard'

export type WatchPublishedTests = (
  token: string,
  onChange: (tests: PublishedTest[]) => void,
  onError: (error: unknown) => void,
) => () => void

interface CadetResultsPageProps {
  token: string
  watch?: WatchPublishedTests
  now?: () => number
}

// The page cadets open from בה"ד 360. No login and no list: a cadet types their own full
// name and sees only their own result.
export function CadetResultsPage({ token, watch = watchFromFirestore, now = Date.now }: CadetResultsPageProps) {
  const [tests, setTests] = useState<PublishedTest[] | null>(null)
  const [hasError, setHasError] = useState(false)
  const [chosenId, setChosenId] = useState<string | null>(null)

  useEffect(
    () =>
      watch(
        token,
        (published) => {
          setHasError(false)
          setTests(published)
        },
        () => setHasError(true),
      ),
    [token, watch],
  )

  const shownTests = (tests ?? [])
    .filter((test) => isPublished(test, now()))
    .sort((first, second) => second.testDate - first.testDate)
  const chosenTest = shownTests.length === 1 ? shownTests[0] : shownTests.find((test) => test.id === chosenId)

  return (
    <div className="cadet-page">
      <div className="cadet-wrap">
        <header className="cadet-header">
          <span className="cadet-mark">
            <AppMark />
          </span>
          <small>{chosenTest ? formatDayMonthYear(new Date(chosenTest.testDate)) : 'בה״ד 1 · גדוד אלון'}</small>
          <h1>{chosenTest ? `התוצאה שלך ב${chosenTest.name}` : 'תוצאות כש״ג'}</h1>
        </header>
        {tests === null && !hasError && <p className="cadet-on-field">טוענים…</p>}
        {hasError && tests === null && (
          <div className="cadet-card cadet-empty">
            <b>אין חיבור כרגע</b>
            <p>בודקים את האינטרנט ומרעננים את הדף.</p>
          </div>
        )}
        {tests !== null && shownTests.length === 0 && (
          <div className="cadet-card cadet-empty">
            <b>התוצאות לא מוצגות כרגע</b>
            <p>הן יופיעו כאן אחרי שהמבחן מסתיים והצוות מאשר.</p>
          </div>
        )}
        {shownTests.length > 1 && !chosenTest && (
          <div className="cadet-choices">
            {shownTests.map((test) => (
              <button
                key={test.id}
                type="button"
                className="cadet-card cadet-choice"
                onClick={() => setChosenId(test.id)}
              >
                <b>{test.name}</b>
                <span>{formatDayMonthYear(new Date(test.testDate))}</span>
              </button>
            ))}
          </div>
        )}
        {chosenTest && (
          <NameLookup
            key={chosenTest.id}
            test={chosenTest}
            onBack={shownTests.length > 1 ? () => setChosenId(null) : undefined}
          />
        )}
        <footer className="cadet-footer">בהצלחה בהמשך 💪</footer>
      </div>
    </div>
  )
}

const PRIVACY_NOTE = 'רק מי שמקליד את השם רואה את התוצאה.'

function NameLookup({ test, onBack }: { test: PublishedTest; onBack?: () => void }) {
  const [name, setName] = useState('')
  const [message, setMessage] = useState<{ text: string; isError: boolean }>({ text: PRIVACY_NOTE, isError: false })
  const [results, setResults] = useState<CadetResult[] | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setMessage({ text: 'מחפשים…', isError: false })
    try {
      const found = await findCadetResults(test, name)
      if (!found) {
        setResults(null)
        setMessage({ text: 'לא מצאנו את השם. בודקים שכתבתם שם פרטי ושם משפחה כמו ברשימה.', isError: true })
        return
      }
      setMessage({ text: '', isError: false })
      setResults(found)
    } catch {
      setMessage({ text: 'משהו השתבש, נסו שוב.', isError: true })
    }
  }

  function lookUpAnother() {
    setResults(null)
    setName('')
    setMessage({ text: PRIVACY_NOTE, isError: false })
  }

  return (
    <div className={results ? 'cadet-card has-result' : 'cadet-card'}>
      {/* Once found, the result has the whole page; another name is one tap away. */}
      {!results && (
        <form className="cadet-form" autoComplete="off" onSubmit={(event) => void handleSubmit(event)}>
          <label htmlFor="cadet-name">שם מלא (פרטי ומשפחה)</label>
          <input
            id="cadet-name"
            value={name}
            placeholder="לדוגמה: ישראל ישראלי"
            required
            onChange={(event) => setName(event.target.value)}
          />
          <button type="submit">הצג</button>
        </form>
      )}
      {message.text && (
        <p className={`cadet-message ${message.isError ? 'is-error' : ''}`.trim()} aria-live="polite">
          {message.text}
        </p>
      )}
      {results && (
        <section aria-label="התוצאה">
          {results.map((result) => (
            <CadetResultCard key={`${result.name}-${result.team}`} result={result} />
          ))}
          <button type="button" className="cadet-again" onClick={lookUpAnother}>
            בדיקת שם אחר
          </button>
        </section>
      )}
      {onBack && !results && (
        <button type="button" className="cadet-again" onClick={onBack}>
          מבחן אחר
        </button>
      )}
    </div>
  )
}

const watchFromFirestore: WatchPublishedTests = (token, onChange, onError) => {
  let stop: (() => void) | null = null
  let isStopped = false
  void Promise.all([import('../../sync/firebase'), import('../../publish/firestoreResults')])
    .then(([{ getFirebase }, { watchPublishedTests }]) => {
      if (!isStopped) stop = watchPublishedTests(getFirebase().firestore, token, onChange, onError)
    })
    .catch(onError)
  return () => {
    isStopped = true
    stop?.()
  }
}
