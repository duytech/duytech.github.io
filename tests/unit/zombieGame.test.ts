import { describe, expect, test } from 'vitest'
import { advanceGame, applyGate, createGameState, type GameState, type Gate, type LevelEvent } from '../../src/zombieGame/zombieGame'
import { LEVEL_EVENTS } from '../../src/zombieGame/zombieLevel'

const STEP_SECONDS = 1 / 60

/** Plays until the run ends or the time is up; chooseX says where the player steers. */
function play(state: GameState, maxSeconds: number, chooseX: (state: GameState) => number) {
  while (state.phase === 'playing' && state.time < maxSeconds) {
    advanceGame(state, STEP_SECONDS, chooseX(state))
  }

  return state
}

/** Picks the better gate, then shoots pillars, then meets the nearest enemy. */
function steerWell(state: GameState) {
  const [gatePair] = state.gatePairs
  if (gatePair && gatePair.distance < 25) {
    const leftCount = applyGate(state.soldierCount, gatePair.left)
    const rightCount = applyGate(state.soldierCount, gatePair.right)

    return leftCount > rightCount ? -0.4 : 0.4
  }
  const pillar = state.enemies.find((enemy) => enemy.kind === 'pillar')
  const [nearestEnemy] = [...state.enemies].sort((first, second) => first.distance - second.distance)
  if (pillar && nearestEnemy.distance > 25) {
    return pillar.x
  }

  return nearestEnemy?.x ?? 0
}

describe('gates', () => {
  test.each<[number, Gate, number]>([
    [3, { operation: 'add', amount: 5 }, 8],
    [3, { operation: 'add', amount: -10 }, 0],
    [4, { operation: 'multiply', amount: 3 }, 12],
    [5, { operation: 'multiply', amount: 0.5 }, 2],
  ])('%i soldiers through %o become %i', (soldierCount, gate, expectedCount) => {
    expect(applyGate(soldierCount, gate)).toBe(expectedCount)
  })

  test('the squad takes only the gate on its side', () => {
    const gates: LevelEvent = { time: 0, kind: 'gates', left: { operation: 'add', amount: 5 }, right: { operation: 'add', amount: 1 } }
    expect(play(createGameState([gates]), 10, () => -0.5).soldierCount).toBe(8)
    expect(play(createGameState([gates]), 10, () => 0.5).soldierCount).toBe(4)
  })
})

describe('enemies', () => {
  test('a bullet kills a zombie in its path', () => {
    const state = createGameState([{ time: 0, kind: 'horde', x: 0, halfWidth: 0.08, count: 1 }])
    play(state, 10, () => 0)
    expect(state.enemies).toHaveLength(0)
    expect(state.soldierCount).toBe(3)
  })

  test('a zombie that reaches the squad costs one soldier', () => {
    const state = createGameState([])
    state.enemies.push({ id: 1, kind: 'zombie', x: 0.13, distance: 0.1, health: 100, maxHealth: 100 })
    advanceGame(state, STEP_SECONDS, 0)
    expect(state.soldierCount).toBe(2)
    expect(state.enemies).toHaveLength(0)
  })

  test('shooting down a pillar gives its reward', () => {
    const state = createGameState([{ time: 0, kind: 'pillar', x: 0, health: 20, reward: { kind: 'soldiers', amount: 8 } }])
    play(state, 10, () => 0)
    expect(state.soldierCount).toBe(11)
  })

  test('a pillar that hits the squad ends a small squad', () => {
    const state = createGameState([{ time: 0, kind: 'pillar', x: 0, health: 9999, reward: { kind: 'fireRate' } }])
    play(state, 20, () => 0)
    expect(state.phase).toBe('lost')
  })

  test('the boss cannot be dodged', () => {
    const state = createGameState([{ time: 0, kind: 'boss', health: 99_999 }])
    play(state, 60, () => 0.9)
    expect(state.phase).toBe('lost')
  })
})

describe('the level', () => {
  test('good choices win in 60 to 90 seconds', () => {
    const state = play(createGameState(LEVEL_EVENTS), 120, steerWell)
    expect(state.phase).toBe('won')
    expect(state.time).toBeGreaterThan(60)
    expect(state.time).toBeLessThan(90)
  })

  test('standing still loses', () => {
    const state = play(createGameState(LEVEL_EVENTS), 120, () => 0)
    expect(state.phase).toBe('lost')
  })
})
