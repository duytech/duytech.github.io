import type { Gate, LevelEvent } from './zombieGame.ts'

const add = (amount: number): Gate => ({ operation: 'add', amount })
const multiply = (amount: number): Gate => ({ operation: 'multiply', amount })

/** What appears at the far end of the bridge, in order of time (seconds). Change the difficulty here. */
export const LEVEL_EVENTS: LevelEvent[] = [
  { time: 0, kind: 'horde', x: 0.4, halfWidth: 0.3, count: 6 },
  { time: 1, kind: 'gates', left: add(5), right: add(-2) },
  { time: 4, kind: 'horde', x: 0, halfWidth: 0.5, count: 14 },
  { time: 7, kind: 'pillar', x: -0.5, health: 60, reward: { kind: 'soldiers', amount: 8 } },
  { time: 8, kind: 'horde', x: 0.5, halfWidth: 0.35, count: 12 },
  { time: 13, kind: 'gates', left: add(-10), right: add(6) },
  { time: 16, kind: 'horde', x: -0.4, halfWidth: 0.5, count: 28 },
  { time: 21, kind: 'pillar', x: 0.5, health: 160, reward: { kind: 'fireRate' } },
  { time: 23, kind: 'horde', x: -0.5, halfWidth: 0.35, count: 20 },
  { time: 28, kind: 'gates', left: multiply(2), right: add(10) },
  { time: 31, kind: 'horde', x: 0, halfWidth: 0.8, count: 50 },
  { time: 36, kind: 'gates', left: add(-20), right: add(12) },
  { time: 39, kind: 'pillar', x: -0.5, health: 500, reward: { kind: 'soldiers', amount: 30 } },
  { time: 41, kind: 'horde', x: 0.5, halfWidth: 0.4, count: 40 },
  { time: 47, kind: 'gates', left: add(15), right: multiply(0.5) },
  { time: 50, kind: 'horde', x: 0, halfWidth: 0.9, count: 70 },
  { time: 54, kind: 'boss', health: 3000 },
  { time: 62, kind: 'horde', x: -0.5, halfWidth: 0.4, count: 20 },
  { time: 68, kind: 'horde', x: 0.5, halfWidth: 0.4, count: 20 },
]
