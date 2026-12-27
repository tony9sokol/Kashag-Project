import { useEffect, useState } from 'react'
import { Icon, type IconName } from '../../components/Icon'
import { formatSeconds } from '../../lib/timeFormatting'
import type { CadetResult } from '../../publish/publishedResults'

const TICK_COUNT = 60
const TICK_DELAY_MILLISECONDS = 16

// A stopwatch dial: the time in the middle, and ticks that light up one by one to the run score.
export function CadetResultCard({ result }: { result: CadetResult }) {
  const [isFilled, setIsFilled] = useState(false)
  useEffect(() => {
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setIsFilled(true)))
    return () => cancelAnimationFrame(frame)
  }, [])

  const margin = result.passUpToSeconds - result.runSeconds
  const litTicks = result.isWalking ? 0 : Math.round(((result.score ?? 0) / 100) * TICK_COUNT)
  const status = describeStatus(result, margin)
  const rankLabel = result.gender === 'F' ? 'מקום בין הצוערות' : 'מקום בין הצוערים'

  return (
    <div className="cadet-result">
      <div className="cadet-who">
        <b>{result.name}</b>
        <span>
          צוות {result.team} · פלוגה {result.company}
        </span>
      </div>
      <div className="cadet-dial">
        <svg viewBox="0 0 200 200" aria-hidden="true">
          {Array.from({ length: TICK_COUNT }, (_, index) => {
            const angle = (index * 2 * Math.PI) / TICK_COUNT
            const inner = index % 5 === 0 ? 80 : 86
            return (
              <line
                key={index}
                className={isFilled && index < litTicks ? 'cadet-tick is-lit' : 'cadet-tick'}
                style={{ transitionDelay: `${index * TICK_DELAY_MILLISECONDS}ms` }}
                x1={100 + inner * Math.sin(angle)}
                y1={100 - inner * Math.cos(angle)}
                x2={100 + 97 * Math.sin(angle)}
                y2={100 - 97 * Math.cos(angle)}
              />
            )
          })}
        </svg>
        <div className="cadet-dial-middle">
          <div className="cadet-dial-time">{formatSeconds(result.runSeconds)}</div>
          <div className="cadet-dial-label">זמן ריצה</div>
          <span className={`cadet-pill is-${status.tone}`}>
            <Icon name={PILL_ICONS[status.tone]} size={16} strokeWidth={2.6} />
            {status.text}
          </span>
        </div>
      </div>
      <div className="cadet-facts">
        <div>
          <b>{result.isWalking || result.score === null ? '—' : result.score}</b>
          <span>ציון ריצה</span>
        </div>
        <div>
          <b>{result.rank === null ? '—' : `${result.rank}/${result.rankedCount}`}</b>
          <span>{rankLabel}</span>
        </div>
        {result.combat ? (
          <div>
            <b>{result.combat.threshold}</b>
            <span>ציון סף</span>
          </div>
        ) : (
          <div>
            <b>{!result.isWalking && margin >= 0 ? formatSeconds(margin) : '—'}</b>
            <span>מהר מהסף</span>
          </div>
        )}
      </div>
      {result.combat && (
        <>
          <ul className="cadet-events">
            {result.combat.events.map((event) => (
              <li key={event.label}>
                <span>
                  {event.label}
                  {event.value !== null && ` · ${event.value}`}
                </span>
                <b>{event.score ?? '—'}</b>
                <span className="cadet-event-bar" aria-hidden="true">
                  <span style={{ width: isFilled ? `${Math.min(event.score ?? 0, 100)}%` : 0 }} />
                </span>
              </li>
            ))}
          </ul>
          <div className="cadet-facts cadet-final-row">
            <div className="is-final">
              <b>{result.combat.finalScore ?? '—'}</b>
              <span>ציון סופי</span>
            </div>
          </div>
        </>
      )}
      {!result.combat && result.pushUps && (
        <div className="cadet-facts">
          <div>
            <b>{result.pushUps.reps ?? 'פטור'}</b>
            <span>שכיבות סמיכה</span>
          </div>
          <div>
            <b>{result.pushUps.score ?? '—'}</b>
            <span>ציון כוח</span>
          </div>
          <div className="is-final">
            <b>{result.pushUps.finalScore ?? '—'}</b>
            <span>ציון סופי</span>
          </div>
        </div>
      )}
      <p className="cadet-note">
        {result.combat
          ? `${result.combat.track}: 30% ריצה, 20% מתח, 20% ${result.combat.events[2].label}, 20% טראפ בר, 10% 2×150`
          : result.isWalking && result.pushUps?.finalScore != null
            ? 'הליכה: הציון הסופי לפי שכיבות הסמיכה בלבד'
            : result.pushUps?.finalScore != null
              ? 'ציון סופי: 70% ריצה ו־30% שכיבות סמיכה'
              : 'הציון לפי טבלת ההישג לריצה בלבד'}
      </p>
    </div>
  )
}

type PillTone = 'full' | 'pass' | 'fail' | 'neutral'

const PILL_ICONS: Record<PillTone, IconName> = { full: 'check', pass: 'check', fail: 'close', neutral: 'clock' }

function describeStatus(result: CadetResult, margin: number): { text: string; tone: PillTone } {
  if (result.isWalking) return { text: 'הליכה', tone: 'neutral' }
  if (result.combat) {
    if (result.combat.isPassed === null) return { text: 'ממתין לתרגילים', tone: 'neutral' }
    return result.combat.isPassed ? PASSED : FAILED
  }
  if ((result.score ?? 0) >= 100) return { text: 'ציון מלא', tone: 'full' }
  return margin >= 0 ? PASSED : FAILED
}

const PASSED = { text: 'עברת את הסף', tone: 'pass' } as const
const FAILED = { text: 'לא עברת את הסף', tone: 'fail' } as const
