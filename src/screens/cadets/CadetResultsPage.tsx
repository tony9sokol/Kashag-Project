import { useEffect, useMemo, useState } from 'react'
import { formatDayMonthYear, formatSeconds } from '../../lib/timeFormatting'
import { isPublished, type PublishedRow, type PublishedTest } from '../../publish/publishedResults'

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

// The page cadets open from בה"ד 360. No login: the link itself is the key, and only what
// the team switched on is there.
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
    <main className="app cadet-page">
      <header className="cadet-header">
        <span className="cadet-eyebrow">בה״ד 1 · גדוד אלון</span>
        <h1>תוצאות כש״ג</h1>
      </header>
      {tests === null && !hasError && <p className="hint-text cadet-status">טוענים…</p>}
      {hasError && tests === null && (
        <div className="card cadet-empty">
          <b>אין חיבור כרגע</b>
          <p className="hint-text">בודקים את האינטרנט ומרעננים את הדף.</p>
        </div>
      )}
      {tests !== null && shownTests.length === 0 && (
        <div className="card cadet-empty">
          <b>התוצאות לא מוצגות כרגע</b>
          <p className="hint-text">הן יופיעו כאן אחרי שהמבחן מסתיים והצוות מאשר.</p>
        </div>
      )}
      {shownTests.length > 1 && !chosenTest && (
        <div className="cadet-test-list">
          <p className="hint-text">בוחרים מבחן:</p>
          {shownTests.map((test) => (
            <button key={test.id} type="button" className="card cadet-test-choice" onClick={() => setChosenId(test.id)}>
              <b>{test.name}</b>
              <span className="hint-text">{formatDayMonthYear(new Date(test.testDate))}</span>
            </button>
          ))}
        </div>
      )}
      {chosenTest && (
        <PublishedTestResults test={chosenTest} onBack={shownTests.length > 1 ? () => setChosenId(null) : undefined} />
      )}
    </main>
  )
}

function PublishedTestResults({ test, onBack }: { test: PublishedTest; onBack?: () => void }) {
  const [query, setQuery] = useState('')
  const typed = normalize(query)
  const matches = typed === '' ? [] : test.rows.filter((row) => normalize(row.name).includes(typed))
  const companies = useMemo(() => groupByCompany(test.rows), [test.rows])

  return (
    <>
      {onBack && (
        <button type="button" className="link-button cadet-back" onClick={onBack}>
          → כל המבחנים
        </button>
      )}
      <div className="cadet-test-title">
        <h2>{test.name}</h2>
        <span className="hint-text">
          {formatDayMonthYear(new Date(test.testDate))} · {test.rows.length} עם זמן
        </span>
      </div>
      <input
        className="cadet-search"
        value={query}
        placeholder="הקלידו את השם שלכם"
        aria-label="חיפוש שם"
        autoComplete="off"
        onChange={(event) => setQuery(event.target.value)}
      />
      {typed !== '' ? (
        matches.length === 0 ? (
          <p className="hint-text cadet-status">לא מצאנו את השם. אולי עוד לא שויך מספר, או שהזמן בבדיקה.</p>
        ) : (
          <ul className="cadet-matches" aria-label="תוצאות החיפוש">
            {matches.map((row) => (
              <li key={`${row.name}-${row.team}`} className="card cadet-match">
                <div>
                  <b>{row.name}</b>
                  <span className="hint-text">
                    צוות {row.team} · פלוגה {row.company}
                  </span>
                </div>
                <div className="cadet-match-numbers">
                  <span className="cadet-time">{formatSeconds(row.runSeconds)}</span>
                  <span className="cadet-score">{describeScore(row)}</span>
                </div>
              </li>
            ))}
          </ul>
        )
      ) : (
        companies.map(([company, rows]) => (
          <section key={company} className="card cadet-company" aria-label={`פלוגה ${company}`}>
            <h3>פלוגה {company}</h3>
            <ul>
              {rows.map((row) => (
                <li key={`${row.name}-${row.team}`} className="cadet-row">
                  <span className="cadet-row-name">
                    {row.name}
                    <span className="hint-text"> · צוות {row.team}</span>
                  </span>
                  <span className="cadet-row-time">{formatSeconds(row.runSeconds)}</span>
                  <span className="cadet-row-score">{describeScore(row)}</span>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </>
  )
}

function describeScore(row: PublishedRow): string {
  if (row.isWalking) return 'הליכה'
  return row.score === null ? '' : `ציון ${row.score}`
}

function groupByCompany(rows: PublishedRow[]): Array<[string, PublishedRow[]]> {
  const groups = new Map<string, PublishedRow[]>()
  for (const row of rows) groups.set(row.company, [...(groups.get(row.company) ?? []), row])
  return [...groups.entries()]
    .sort(([first], [second]) => first.localeCompare(second, 'he'))
    .map(([company, companyRows]) => [
      company,
      [...companyRows].sort(
        (first, second) =>
          first.team.localeCompare(second.team, 'he', { numeric: true }) || first.name.localeCompare(second.name, 'he'),
      ),
    ])
}

function normalize(text: string): string {
  return text.trim().replace(/\s+/g, ' ')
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
