import { useEffect, useState } from 'react'
import { formatSeconds } from '../../lib/timeFormatting'
import type { CadetResult } from '../../publish/publishedResults'

const RING_LENGTH = 490.1
const TICKS = Array.from({ length: 60 }, (_, index) => {
  const angle = (index * 6 * Math.PI) / 180
  const inner = index % 5 ? 93 : 89
  return {
    x1: 100 + inner * Math.sin(angle),
    y1: 100 - inner * Math.cos(angle),
    x2: 100 + 97 * Math.sin(angle),
    y2: 100 - 97 * Math.cos(angle),
    width: index % 5 ? 1 : 2,
  }
})

// A stopwatch dial: the time in the middle, and a ring that fills with the run score.
export function CadetResultCard({ result }: { result: CadetResult }) {
  const [isFilled, setIsFilled] = useState(false)
  useEffect(() => {
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setIsFilled(true)))
    return () => cancelAnimationFrame(frame)
  }, [])

  const margin = result.passUpToSeconds - result.runSeconds
  const fill = result.isWalking ? 0 : Math.max(result.score ?? 0, 3) / 100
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
          <g>
            {TICKS.map((tick, index) => (
              <line key={index} {...tick} stroke="var(--cadet-mute)" strokeWidth={tick.width} opacity={0.6} />
            ))}
          </g>
          <circle cx="100" cy="100" r="78" fill="none" stroke="var(--cadet-line)" strokeWidth="12" />
          <circle
            className="cadet-ring"
            cx="100"
            cy="100"
            r="78"
            fill="none"
            stroke="var(--cadet-accent)"
            strokeWidth="12"
            strokeLinecap="round"
            transform="rotate(-90 100 100)"
            strokeDasharray={RING_LENGTH}
            strokeDashoffset={isFilled ? RING_LENGTH * (1 - fill) : RING_LENGTH}
          />
        </svg>
        <div className="cadet-dial-middle">
          <div className="cadet-dial-time">{formatSeconds(result.runSeconds)}</div>
          <div className="cadet-dial-label">זמן ריצה</div>
          <span className="cadet-pill">{describeStatus(result, margin)}</span>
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
            <span>מתחת לסף</span>
          </div>
        )}
      </div>
      {result.combat && (
        <>
          <div className="cadet-facts cadet-events">
            {result.combat.events.map((event) => (
              <div key={event.label}>
                <b>{event.score ?? '—'}</b>
                <span>
                  {event.label}
                  {event.value !== null && ` · ${event.value}`}
                </span>
              </div>
            ))}
          </div>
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

function describeStatus(result: CadetResult, margin: number): string {
  if (result.isWalking) return 'הליכה'
  if (result.combat) {
    if (result.combat.isPassed === null) return 'ממתין לתרגילים'
    return result.combat.isPassed ? 'עברת את הסף' : 'מתחת לסף'
  }
  if ((result.score ?? 0) >= 100) return 'ציון מלא'
  return margin >= 0 ? 'עברת את הסף' : 'מתחת לסף'
}
