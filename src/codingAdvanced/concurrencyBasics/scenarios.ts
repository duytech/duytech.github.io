import type { Lang } from '../../i18n.ts'

export type TaskName = 'A' | 'B' | 'C'

export interface Segment {
  task: TaskName
  start: number
  duration: number
  kind: 'work' | 'wait'
}

export interface Lane {
  label: string
  segments: Segment[]
}

export type ScenarioId = 'sequential' | 'concurrent' | 'parallel' | 'blocking' | 'asynchronous'

export interface Scenario {
  id: ScenarioId
  workload: 'cpu' | 'io'
  title: Record<Lang, string>
  description: Record<Lang, string>
  lanes: Lane[]
}

/** Every timeline is this wide, so their lengths can be compared by eye. */
export const TIMELINE_DURATION = 12

function work(task: TaskName, start: number, duration: number): Segment {
  return { task, start, duration, kind: 'work' }
}

function wait(task: TaskName, start: number, duration: number): Segment {
  return { task, start, duration, kind: 'wait' }
}

// Each task takes 4 units: 4 of work for 'cpu', and 1 of work + 2 of waiting + 1 of work for 'io'.
export const scenarios: Record<ScenarioId, Scenario> = {
  sequential: {
    id: 'sequential',
    workload: 'cpu',
    title: { vi: 'Tuần tự', en: 'Sequential' },
    description: {
      vi: 'Một core làm xong hẳn task này mới sang task khác.',
      en: 'One core finishes a task before it starts the next one.',
    },
    lanes: [{ label: 'Core 1', segments: [work('A', 0, 4), work('B', 4, 4), work('C', 8, 4)] }],
  },
  concurrent: {
    id: 'concurrent',
    workload: 'cpu',
    title: { vi: 'Concurrency', en: 'Concurrency' },
    description: {
      vi: 'Một core xoay vòng giữa ba task. Tổng thời gian không giảm, nhưng cả ba cùng tiến triển.',
      en: 'One core switches between three tasks. The total is not shorter, but all three make progress.',
    },
    lanes: [
      {
        label: 'Core 1',
        segments: [
          work('A', 0, 1),
          work('B', 1, 1),
          work('C', 2, 1),
          work('A', 3, 1),
          work('B', 4, 1),
          work('C', 5, 1),
          work('A', 6, 1),
          work('B', 7, 1),
          work('C', 8, 1),
          work('A', 9, 1),
          work('B', 10, 1),
          work('C', 11, 1),
        ],
      },
    ],
  },
  parallel: {
    id: 'parallel',
    workload: 'cpu',
    title: { vi: 'Parallelism', en: 'Parallelism' },
    description: {
      vi: 'Ba core chạy ba task cùng một thời điểm.',
      en: 'Three cores run three tasks at the same moment.',
    },
    lanes: [
      { label: 'Core 1', segments: [work('A', 0, 4)] },
      { label: 'Core 2', segments: [work('B', 0, 4)] },
      { label: 'Core 3', segments: [work('C', 0, 4)] },
    ],
  },
  blocking: {
    id: 'blocking',
    workload: 'io',
    title: { vi: 'Đồng bộ (block)', en: 'Synchronous (blocking)' },
    description: {
      vi: 'Thread đứng yên trong lúc chờ I/O, không làm được việc khác.',
      en: 'The thread stands still while it waits for I/O and can do nothing else.',
    },
    lanes: [
      {
        label: 'Thread',
        segments: [
          work('A', 0, 1),
          wait('A', 1, 2),
          work('A', 3, 1),
          work('B', 4, 1),
          wait('B', 5, 2),
          work('B', 7, 1),
          work('C', 8, 1),
          wait('C', 9, 2),
          work('C', 11, 1),
        ],
      },
    ],
  },
  asynchronous: {
    id: 'asynchronous',
    workload: 'io',
    title: { vi: 'Asynchronous', en: 'Asynchronous' },
    description: {
      vi: 'Trong lúc một task chờ I/O, thread được trả lại để chạy task khác. Chỉ một thread mà vẫn nhanh gấp đôi.',
      en: 'While a task waits for I/O, the thread is free to run another one. Still one thread, yet twice as fast.',
    },
    lanes: [
      {
        label: 'Thread',
        segments: [work('A', 0, 1), work('B', 1, 1), work('C', 2, 1), work('A', 3, 1), work('B', 4, 1), work('C', 5, 1)],
      },
      { label: 'I/O A', segments: [wait('A', 1, 2)] },
      { label: 'I/O B', segments: [wait('B', 2, 2)] },
      { label: 'I/O C', segments: [wait('C', 3, 2)] },
    ],
  },
}

export function totalDuration(scenario: Scenario): number {
  const segments = scenario.lanes.flatMap((lane) => lane.segments)
  const segmentEnds = segments.map((segment) => segment.start + segment.duration)

  return Math.max(...segmentEnds)
}
