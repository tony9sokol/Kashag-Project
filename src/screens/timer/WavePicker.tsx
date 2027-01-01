import { useEffect, useRef, useState } from 'react'
import { Icon } from '../../components/Icon'
import { MAXIMUM_WAVES, type TestData } from '../../db/schema'
import { COUNTDOWN_SECONDS, startWave } from '../../db/timerRepository'
import { getActiveWaves } from '../../db/timerSelectors'
import { countSoldiers } from '../testProgress'
import { GroupTiles } from './GroupTiles'
import { findWaitingCompanies } from './waitingCompanies'
import { countInSelection, findWaitingMarks, findWaitingTeams } from './waitingSoldiers'
import { buildWaveLabel, describeWave, findMarkLabel } from './waveSelection'

// Everyone still waiting, in one start: also whoever is added to the list later.
const EVERYONE_LABEL = 'כולם'

interface WavePickerProps {
  testData: TestData
  // Before the first start the picker is the whole screen, and its button sits where the
  // finish button will be. Later it opens above the finish button, which stays in reach.
  onClose?: () => void
  // A phone that only starts leaves the timer to the one that finishes.
  takesTimer?: boolean
}

export function WavePicker({ testData, onClose, takesTimer = true }: WavePickerProps) {
  const [selectedCompanies, setSelectedCompanies] = useState<string[]>([])
  const [selectedMarks, setSelectedMarks] = useState<string[]>([])
  const pickerRef = useRef<HTMLDivElement>(null)
  const isInline = onClose !== undefined
  // On a short phone it opens under the finish button, so bring it up to where it is seen.
  useEffect(() => {
    if (isInline) pickerRef.current?.scrollIntoView?.({ block: 'start', behavior: 'smooth' })
  }, [isInline])
  const waitingCompanies = findWaitingCompanies(testData)
  const waitingMarks = findWaitingMarks(testData)
  const companiesToStart = waitingCompanies.filter((company) => selectedCompanies.includes(company))
  const marksToStart = waitingMarks.filter((mark) => selectedMarks.includes(mark))
  const isEveryoneSelected =
    companiesToStart.length === waitingCompanies.length && marksToStart.length === waitingMarks.length
  const waveLabel = isEveryoneSelected ? EVERYONE_LABEL : buildWaveLabel(companiesToStart, marksToStart)
  const hasSelection = companiesToStart.length + marksToStart.length > 0
  const hasReachedWaveLimit = getActiveWaves(testData.waves).length >= MAXIMUM_WAVES

  function toggleEveryone() {
    setSelectedCompanies(isEveryoneSelected ? [] : waitingCompanies)
    setSelectedMarks(isEveryoneSelected ? [] : waitingMarks)
  }

  async function handleStart() {
    // Everyone is one open start, so whoever is listed or added later belongs to it too.
    const selection = isEveryoneSelected
      ? { teamIds: [], markGroups: [], companies: [], label: EVERYONE_LABEL }
      : {
          teamIds: findWaitingTeams(testData)
            .filter((team) => companiesToStart.includes(team.company))
            .map((team) => team.id),
          markGroups: marksToStart,
          companies: companiesToStart,
          label: waveLabel,
        }
    await startWave(testData.test, selection, takesTimer)
    setSelectedCompanies([])
    setSelectedMarks([])
    onClose?.()
  }

  if (waitingCompanies.length + waitingMarks.length === 0) return null

  const isDisabled = !hasSelection || hasReachedWaveLimit
  const startName = isEveryoneSelected ? EVERYONE_LABEL : describeWave(companiesToStart, marksToStart, waveLabel)
  const startCount = countInSelection(testData, companiesToStart, marksToStart, isEveryoneSelected)
  const startDetail = hasReachedWaveLimit
    ? `הגעתם ל-${MAXIMUM_WAVES} הזנקות`
    : hasSelection
      ? `${startName}${startCount > 0 ? ` · ${countSoldiers(startCount)}` : ''}`
      : 'בוחרים מי מזנק'
  const startAriaLabel = isDisabled ? undefined : `הזנקה: ${waveLabel}`

  return (
    <div ref={pickerRef} className={isInline ? 'wave-picker is-inline' : 'wave-picker'}>
      <div className="title-row">
        <h2 className="screen-title">{isInline ? 'מי מזנק?' : 'מי מזנק עכשיו?'}</h2>
        <button
          type="button"
          aria-pressed={isEveryoneSelected}
          className={`chip ${isEveryoneSelected ? 'selected' : ''}`.trim()}
          onClick={toggleEveryone}
        >
          כולם ביחד
        </button>
        {onClose && (
          <button type="button" className="icon-button" aria-label="סגירת הבחירה" onClick={onClose}>
            <Icon name="close" />
          </button>
        )}
      </div>
      <GroupTiles
        label="פלוגות"
        choices={waitingCompanies.map((company) => ({
          value: company,
          label: company,
          soldierCount: countInSelection(testData, [company], [], false),
        }))}
        selectedValues={selectedCompanies}
        onSelectionChange={setSelectedCompanies}
      />
      <GroupTiles
        label="קבוצות שמזנקות בנפרד"
        choices={waitingMarks.map((mark) => ({
          value: mark,
          label: findMarkLabel(mark),
          soldierCount: countInSelection(testData, [], [mark], false),
        }))}
        selectedValues={selectedMarks}
        onSelectionChange={setSelectedMarks}
      />
      {onClose ? (
        <button
          type="button"
          className="button start-wave-button"
          disabled={isDisabled}
          aria-label={startAriaLabel}
          onClick={() => void handleStart()}
        >
          {isDisabled ? startDetail : `הזנקה: ${startDetail}`}
        </button>
      ) : (
        <>
          <p className="hint-text timer-hint">
            אחרי הלחיצה יש {COUNTDOWN_SECONDS} שניות ספירה לאחור, ואפשר לבטל. אפשר להזניק גם בלי רשימה.
          </p>
          <div className="timer-dock">
            <button
              type="button"
              className="dock-button"
              disabled={isDisabled}
              aria-label={startAriaLabel}
              onClick={() => void handleStart()}
            >
              <b>הזנקה</b>
              <small>{startDetail}</small>
            </button>
          </div>
        </>
      )}
    </div>
  )
}
