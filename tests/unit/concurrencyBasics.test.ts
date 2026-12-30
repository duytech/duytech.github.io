import { describe, expect, test } from 'vitest'
import { scenarios, totalDuration, type Segment } from '../../src/codingAdvanced/concurrencyBasics/scenarios'

const allScenarios = Object.values(scenarios)

function expectNoOverlap(segments: Segment[]) {
  const sortedSegments = segments.toSorted((first, second) => first.start - second.start)
  let previousEnd = 0
  for (const segment of sortedSegments) {
    expect(segment.start).toBeGreaterThanOrEqual(previousEnd)
    previousEnd = segment.start + segment.duration
  }
}

function sumDurations(segments: Segment[], kind: Segment['kind']): number {
  const matchingSegments = segments.filter((segment) => segment.kind === kind)

  return matchingSegments.reduce((sum, segment) => sum + segment.duration, 0)
}

describe('concurrency scenarios', () => {
  test('total durations', () => {
    const totals = allScenarios.map((scenario) => [scenario.id, totalDuration(scenario)])

    expect(Object.fromEntries(totals)).toEqual({ sequential: 12, concurrent: 12, parallel: 4, blocking: 12, asynchronous: 6 })
  })

  test.each(allScenarios)('$id: a lane does one thing at a time', (scenario) => {
    for (const lane of scenario.lanes) {
      expectNoOverlap(lane.segments)
    }
  })

  test.each(allScenarios)('$id: every task is in one place at a time and does its full work', (scenario) => {
    const segments = scenario.lanes.flatMap((lane) => lane.segments)
    const expectedDurations = scenario.workload === 'cpu' ? { work: 4, wait: 0 } : { work: 2, wait: 2 }

    for (const task of ['A', 'B', 'C']) {
      const taskSegments = segments.filter((segment) => segment.task === task)
      expectNoOverlap(taskSegments)
      const actualDurations = { work: sumDurations(taskSegments, 'work'), wait: sumDurations(taskSegments, 'wait') }
      expect(actualDurations).toEqual(expectedDurations)
    }
  })
})
