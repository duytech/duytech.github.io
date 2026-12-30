import { describe, expect, test } from 'vitest'
import { scenarios, totalDuration, type Scenario, type Segment } from '../../src/codingAdvanced/concurrencyBasics/scenarios'

const TASKS = ['A', 'B', 'C']

const allScenarios = Object.values(scenarios)
const cpuScenarios = allScenarios.filter((scenario) => scenario.workload === 'cpu')
const ioScenarios = allScenarios.filter((scenario) => scenario.workload === 'io')

function segmentsOfTask(scenario: Scenario, task: string): Segment[] {
  const segments = scenario.lanes.flatMap((lane) => lane.segments)

  return segments.filter((segment) => segment.task === task)
}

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
    const durationById = Object.fromEntries(totals)

    expect(durationById).toEqual({ sequential: 12, concurrent: 12, parallel: 4, blocking: 12, asynchronous: 6 })
  })

  test.each(allScenarios)('$id: a lane does one thing at a time', (scenario) => {
    for (const lane of scenario.lanes) {
      expectNoOverlap(lane.segments)
    }
  })

  test.each(allScenarios)('$id: every task is in one place at a time', (scenario) => {
    for (const task of TASKS) {
      expectNoOverlap(segmentsOfTask(scenario, task))
    }
  })

  test.each(cpuScenarios)('$id: every CPU task works for 4 and never waits', (scenario) => {
    for (const task of TASKS) {
      const taskSegments = segmentsOfTask(scenario, task)
      const durations = { work: sumDurations(taskSegments, 'work'), wait: sumDurations(taskSegments, 'wait') }

      expect(durations).toEqual({ work: 4, wait: 0 })
    }
  })

  test.each(ioScenarios)('$id: every I/O task works for 2 and waits for 2', (scenario) => {
    for (const task of TASKS) {
      const taskSegments = segmentsOfTask(scenario, task)
      const durations = { work: sumDurations(taskSegments, 'work'), wait: sumDurations(taskSegments, 'wait') }

      expect(durations).toEqual({ work: 2, wait: 2 })
    }
  })
})
