import type { BossName } from './zombieBosses.ts'
import type { Gate, LevelEvent, Reward } from './zombieGame.ts'
import type { WeaponName } from './zombieWeapons.ts'

export type LevelNumber = 1 | 2 | 3 | 4 | 5

export interface Level {
  bossName: BossName
  /** What appears at the far end of the bridge, in order of time (seconds). */
  events: LevelEvent[]
}

const add = (amount: number): Gate => ({ operation: 'add', amount })
const multiply = (amount: number): Gate => ({ operation: 'multiply', amount })
const soldiers = (amount: number): Reward => ({ kind: 'soldiers', amount })
const weapon = (weaponName: WeaponName): Reward => ({ kind: 'weapon', weaponName })
const FIRE_RATE: Reward = { kind: 'fireRate' }
const DAMAGE: Reward = { kind: 'damage' }

/** Change the difficulty here. */
export const LEVELS: Record<LevelNumber, Level> = {
  // Gates, pillars and the first new gun.
  1: {
    bossName: 'cyclops',
    events: [
      { time: 0, kind: 'horde', x: 0.4, halfWidth: 0.3, count: 6 },
      { time: 1, kind: 'gates', left: add(5), right: add(-2) },
      { time: 4, kind: 'horde', x: 0, halfWidth: 0.5, count: 14 },
      { time: 7, kind: 'pillar', x: -0.5, health: 60, reward: soldiers(8) },
      { time: 8, kind: 'horde', x: 0.5, halfWidth: 0.35, count: 12 },
      { time: 13, kind: 'gates', left: add(-10), right: add(6) },
      { time: 16, kind: 'horde', x: -0.4, halfWidth: 0.5, count: 28 },
      { time: 21, kind: 'pillar', x: 0.5, health: 160, reward: weapon('machineGun') },
      { time: 23, kind: 'horde', x: -0.5, halfWidth: 0.35, count: 20 },
      { time: 28, kind: 'gates', left: multiply(2), right: add(10) },
      { time: 31, kind: 'horde', x: 0, halfWidth: 0.8, count: 50 },
      { time: 36, kind: 'gates', left: add(-20), right: add(12) },
      { time: 39, kind: 'pickup', x: -0.5, reward: DAMAGE },
      { time: 41, kind: 'horde', x: 0.5, halfWidth: 0.4, count: 40 },
      { time: 47, kind: 'gates', left: add(15), right: multiply(0.5) },
      { time: 50, kind: 'horde', x: 0, halfWidth: 0.9, count: 60 },
      { time: 54, kind: 'boss', bossName: 'cyclops', health: 2700 },
      { time: 62, kind: 'horde', x: -0.5, halfWidth: 0.4, count: 20 },
      { time: 68, kind: 'horde', x: 0.5, halfWidth: 0.4, count: 20 },
    ],
  },
  // Runners, and the shotgun against crowds.
  2: {
    bossName: 'spider',
    events: [
      { time: 0, kind: 'gates', left: add(-1), right: add(6) },
      { time: 2, kind: 'horde', x: -0.3, halfWidth: 0.4, count: 12 },
      { time: 6, kind: 'pickup', x: 0.6, reward: weapon('shotgun') },
      { time: 8, kind: 'horde', x: -0.4, halfWidth: 0.4, count: 8, zombieKind: 'runner' },
      { time: 12, kind: 'gates', left: add(8), right: add(-5) },
      { time: 15, kind: 'horde', x: 0.2, halfWidth: 0.7, count: 36 },
      { time: 20, kind: 'pillar', x: -0.5, health: 160, reward: soldiers(12) },
      { time: 22, kind: 'horde', x: 0.5, halfWidth: 0.4, count: 14, zombieKind: 'runner' },
      { time: 27, kind: 'gates', left: add(12), right: multiply(2) },
      { time: 30, kind: 'horde', x: 0, halfWidth: 0.9, count: 60 },
      { time: 35, kind: 'pickup', x: -0.7, reward: FIRE_RATE },
      { time: 37, kind: 'horde', x: 0.4, halfWidth: 0.5, count: 24, zombieKind: 'runner' },
      { time: 42, kind: 'gates', left: multiply(0.5), right: add(14) },
      { time: 45, kind: 'pillar', x: 0.5, health: 450, reward: soldiers(20) },
      { time: 47, kind: 'horde', x: -0.5, halfWidth: 0.4, count: 40 },
      { time: 53, kind: 'boss', bossName: 'spider', health: 4200 },
      { time: 62, kind: 'pickup', x: 0.6, reward: DAMAGE },
    ],
  },
  // Brutes, and rockets to blast them.
  3: {
    bossName: 'toad',
    events: [
      { time: 0, kind: 'gates', left: add(7), right: add(3) },
      { time: 3, kind: 'horde', x: 0, halfWidth: 0.7, count: 20 },
      { time: 8, kind: 'pillar', x: 0.5, health: 90, reward: weapon('rocket') },
      { time: 10, kind: 'horde', x: -0.5, halfWidth: 0.2, count: 1, zombieKind: 'brute', health: 30 },
      { time: 14, kind: 'gates', left: add(-8), right: add(10) },
      { time: 17, kind: 'horde', x: -0.2, halfWidth: 0.7, count: 48 },
      { time: 22, kind: 'horde', x: 0.4, halfWidth: 0.4, count: 2, zombieKind: 'brute', health: 60 },
      { time: 25, kind: 'pickup', x: -0.6, reward: DAMAGE },
      { time: 28, kind: 'gates', left: multiply(2), right: multiply(0.5) },
      { time: 31, kind: 'horde', x: 0, halfWidth: 0.9, count: 60 },
      { time: 34, kind: 'horde', x: 0.5, halfWidth: 0.4, count: 16, zombieKind: 'runner' },
      { time: 38, kind: 'pillar', x: -0.5, health: 420, reward: soldiers(25) },
      { time: 41, kind: 'horde', x: 0.4, halfWidth: 0.5, count: 3, zombieKind: 'brute', health: 90 },
      { time: 46, kind: 'gates', left: add(20), right: add(-20) },
      { time: 48, kind: 'pickup', x: 0.6, reward: FIRE_RATE },
      { time: 51, kind: 'horde', x: 0, halfWidth: 0.9, count: 60 },
      { time: 56, kind: 'boss', bossName: 'toad', health: 5000 },
    ],
  },
  // The laser goes through whole columns; the shield makes the boss a matter of time.
  4: {
    bossName: 'golem',
    events: [
      { time: 0, kind: 'gates', left: add(4), right: add(8) },
      { time: 2, kind: 'horde', x: 0.4, halfWidth: 0.5, count: 14, zombieKind: 'runner' },
      { time: 6, kind: 'pickup', x: -0.6, reward: weapon('laser') },
      { time: 9, kind: 'horde', x: 0, halfWidth: 0.4, count: 40 },
      { time: 14, kind: 'gates', left: add(12), right: add(-12) },
      { time: 17, kind: 'horde', x: 0, halfWidth: 0.8, count: 3, zombieKind: 'brute', health: 50 },
      { time: 21, kind: 'pillar', x: 0.5, health: 260, reward: soldiers(15) },
      { time: 24, kind: 'horde', x: -0.5, halfWidth: 0.4, count: 24, zombieKind: 'runner' },
      { time: 29, kind: 'gates', left: add(-25), right: multiply(2) },
      { time: 32, kind: 'horde', x: 0, halfWidth: 0.9, count: 70 },
      { time: 37, kind: 'pickup', x: 0.7, reward: FIRE_RATE },
      { time: 39, kind: 'horde', x: -0.4, halfWidth: 0.5, count: 4, zombieKind: 'brute', health: 110 },
      { time: 44, kind: 'gates', left: add(20), right: add(5) },
      { time: 47, kind: 'pillar', x: -0.5, health: 700, reward: DAMAGE },
      { time: 50, kind: 'horde', x: 0.5, halfWidth: 0.4, count: 40 },
      { time: 55, kind: 'boss', bossName: 'golem', health: 5400 },
      { time: 63, kind: 'horde', x: 0, halfWidth: 0.9, count: 24, zombieKind: 'runner' },
    ],
  },
  // Everything at once.
  5: {
    bossName: 'overlord',
    events: [
      { time: 0, kind: 'gates', left: add(9), right: add(-3) },
      { time: 2, kind: 'horde', x: 0, halfWidth: 0.7, count: 24 },
      { time: 6, kind: 'pickup', x: -0.6, reward: weapon('shotgun') },
      { time: 8, kind: 'horde', x: 0.4, halfWidth: 0.5, count: 16, zombieKind: 'runner' },
      { time: 12, kind: 'gates', left: add(-15), right: add(12) },
      { time: 15, kind: 'horde', x: 0, halfWidth: 0.8, count: 3, zombieKind: 'brute', health: 70 },
      { time: 19, kind: 'pillar', x: 0.5, health: 300, reward: weapon('rocket') },
      { time: 22, kind: 'horde', x: -0.3, halfWidth: 0.6, count: 50 },
      { time: 27, kind: 'gates', left: multiply(2), right: add(12) },
      { time: 30, kind: 'horde', x: 0, halfWidth: 0.9, count: 36, zombieKind: 'runner' },
      { time: 34, kind: 'pickup', x: 0.7, reward: FIRE_RATE },
      { time: 36, kind: 'horde', x: -0.3, halfWidth: 0.6, count: 5, zombieKind: 'brute', health: 110 },
      { time: 41, kind: 'gates', left: multiply(0.5), right: multiply(1.5) },
      { time: 44, kind: 'pillar', x: -0.5, health: 700, reward: weapon('laser') },
      { time: 47, kind: 'horde', x: 0.4, halfWidth: 0.5, count: 60 },
      { time: 52, kind: 'pickup', x: -0.7, reward: DAMAGE },
      { time: 54, kind: 'gates', left: add(25), right: add(-30) },
      { time: 57, kind: 'boss', bossName: 'overlord', health: 7600 },
      { time: 67, kind: 'pickup', x: 0.7, reward: FIRE_RATE },
    ],
  },
}

export const LEVEL_NUMBERS: LevelNumber[] = [1, 2, 3, 4, 5]
