import { describe, expect, it } from 'vitest'
import { createEmptyMeasurement, type Measurement } from './measurement'
import { measurementReducer, type MeasurementAction } from './measurementReducer'

function applyActions(actions: MeasurementAction[], initial: Measurement = createEmptyMeasurement()): Measurement {
  return actions.reduce(measurementReducer, initial)
}

const startGroups = (groupNames: string[], startTime: number): MeasurementAction[] => [
  { type: 'countdownRequested', groupNames, startTime },
  { type: 'countdownCompleted' },
]

describe('measurementReducer', () => {
  it('starts the requested groups at the countdown start time', () => {
    const measurement = applyActions(startGroups(['first', 'second'], 5000))
    expect(measurement.groupStartTimes).toEqual({ first: 5000, second: 5000 })
    expect(measurement.countdown).toBeNull()
  })

  it('keeps the original start time of a group that already started', () => {
    const measurement = applyActions([...startGroups(['first'], 1000), ...startGroups(['first', 'second'], 9000)])
    expect(measurement.groupStartTimes).toEqual({ first: 1000, second: 9000 })
  })

  it('ignores a countdown request while another countdown is in progress', () => {
    const measurement = applyActions([
      { type: 'countdownRequested', groupNames: ['first'], startTime: 1000 },
      { type: 'countdownRequested', groupNames: ['second'], startTime: 2000 },
    ])
    expect(measurement.countdown).toEqual({ startTime: 1000, groupNames: ['first'] })
  })

  it('starts nothing when the countdown is cancelled', () => {
    const measurement = applyActions([
      { type: 'countdownRequested', groupNames: ['first'], startTime: 1000 },
      { type: 'countdownCancelled' },
      { type: 'countdownCompleted' },
    ])
    expect(measurement.groupStartTimes).toEqual({})
  })

  it('records finishes only while running', () => {
    const beforeStart = applyActions([{ type: 'finishRecorded', finishTime: 500 }])
    const running = applyActions([...startGroups(['first'], 1000), { type: 'finishRecorded', finishTime: 2000 }])
    const ended = measurementReducer({ ...running, hasEnded: true }, { type: 'finishRecorded', finishTime: 3000 })
    expect(beforeStart.finishTimes).toEqual([])
    expect(running.finishTimes).toEqual([2000])
    expect(ended.finishTimes).toEqual([2000])
  })

  it('removes the last finish', () => {
    const measurement = applyActions([
      ...startGroups(['first'], 1000),
      { type: 'finishRecorded', finishTime: 2000 },
      { type: 'finishRecorded', finishTime: 3000 },
      { type: 'lastFinishRemoved' },
    ])
    expect(measurement.finishTimes).toEqual([2000])
  })

  it('cancels the start of a single group', () => {
    const measurement = applyActions([
      ...startGroups(['first', 'second'], 1000),
      { type: 'groupStartCancelled', groupName: 'first' },
    ])
    expect(measurement.groupStartTimes).toEqual({ second: 1000 })
  })

  it('clears everything for a new measurement', () => {
    const measurement = applyActions([
      ...startGroups(['first'], 1000),
      { type: 'measurementEnded' },
      { type: 'measurementCleared' },
    ])
    expect(measurement).toEqual(createEmptyMeasurement())
  })
})
