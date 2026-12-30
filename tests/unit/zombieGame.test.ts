import { describe, expect, test } from 'vitest'
import {
  advanceGame, applyGate, createGameState, squadHalfWidth, type Enemy, type GameState, type Gate, type LevelEvent,
} from '../../src/zombieGame/zombieGame'
import { LEVEL_NUMBERS, LEVELS } from '../../src/zombieGame/zombieLevels'

const STEP_SECONDS = 1 / 60

/** Plays until the run ends or the time is up; chooseX says where the player steers. */
function play(state: GameState, maxSeconds: number, chooseX: (state: GameState) => number) {
  while (state.phase === 'playing' && state.time < maxSeconds) {
    advanceGame(state, STEP_SECONDS, chooseX(state))
  }

  return state
}

/** An enemy with a lot of health right in front of the squad, unless a test changes it. */
function enemy(changes: Partial<Enemy> = {}): Enemy {
  return { id: 1, kind: 'zombie', x: 0, distance: 10, health: 1000, maxHealth: 1000, age: 0, ...changes }
}

/** Picks the better gate, dodges slime, fetches items, shoots pillars and meets the nearest enemy, in that order. */
function steerWell(state: GameState) {
  const [gatePair] = state.gatePairs
  if (gatePair && gatePair.distance < 25) {
    const leftCount = applyGate(state.soldierCount, gatePair.left)
    const rightCount = applyGate(state.soldierCount, gatePair.right)

    return leftCount > rightCount ? -0.4 : 0.4
  }
  const dangerWidth = squadHalfWidth(state.soldierCount) + 0.2
  const slime = state.enemies.find(({ kind, x, distance }) => {
    return kind === 'slime' && distance < 45 && Math.abs(x - state.squadX) < dangerWidth
  })
  if (slime) {
    return slime.x > 0 ? slime.x - 0.6 : slime.x + 0.6
  }
  const shootableEnemies = state.enemies.filter(({ kind }) => kind !== 'slime')
  const [nearestEnemy] = shootableEnemies.sort((first, second) => first.distance - second.distance)
  const nearestDistance = nearestEnemy?.distance ?? Infinity
  const [pickup] = state.pickups
  if (pickup && pickup.distance < 20 && nearestDistance >= 12) {
    return pickup.x
  }
  const pillar = shootableEnemies.find(({ kind }) => kind === 'pillar')
  if (pillar && pillar.distance < 62 && nearestDistance > 25) {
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
    const newCount = applyGate(soldierCount, gate)

    expect(newCount).toBe(expectedCount)
  })

  test.each([
    ['left', -0.5, 8],
    ['right', 0.5, 4],
  ])('the squad takes only the %s gate on its side', (_side, squadX, expectedCount) => {
    const gates: LevelEvent = { time: 0, kind: 'gates', left: { operation: 'add', amount: 5 }, right: { operation: 'add', amount: 1 } }
    const state = createGameState([gates])

    play(state, 10, () => squadX)

    expect(state.soldierCount).toBe(expectedCount)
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
    state.enemies.push(enemy({ x: 0.13, distance: 0.1 }))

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
    const state = createGameState([{ time: 0, kind: 'boss', bossName: 'cyclops', health: 99_999 }])

    play(state, 60, () => 0.9)

    expect(state.phase).toBe('lost')
  })
})

describe('items', () => {
  test.each([
    ['running into an item gives its weapon', 0.6, 'laser'],
    ['running past an item keeps the rifle', -0.6, 'rifle'],
  ])('%s', (_caseName, squadX, expectedWeapon) => {
    const item: LevelEvent = { time: 0, kind: 'pickup', x: 0.6, reward: { kind: 'weapon', weaponName: 'laser' } }
    const state = createGameState([item])

    play(state, 10, () => squadX)

    expect(state.weaponName).toBe(expectedWeapon)
  })

  test('ammo items make the squad stronger', () => {
    const state = createGameState([
      { time: 0, kind: 'pickup', x: 0, reward: { kind: 'damage' } },
      { time: 1, kind: 'pickup', x: 0, reward: { kind: 'fireRate' } },
    ])

    play(state, 12, () => 0)

    expect(state.damageFactor).toBeGreaterThan(1)
    expect(state.volleyTimeFactor).toBeLessThan(1)
  })
})

describe('weapons', () => {
  test('a laser goes through every enemy and hurts each one once', () => {
    const state = createGameState([])
    state.weaponName = 'laser'
    state.soldierCount = 1
    state.enemies.push(enemy({ id: 1, kind: 'pillar', distance: 20 }), enemy({ id: 2, kind: 'pillar', distance: 30 }))

    play(state, 0.4, () => 0)
    const [nearHealth, farHealth] = state.enemies.map(({ health }) => health)

    expect(nearHealth).toBeCloseTo(1000 - 1.6)
    expect(farHealth).toBe(nearHealth)
  })

  test('a rocket also hurts the enemies beside its target', () => {
    const state = createGameState([])
    state.weaponName = 'rocket'
    state.soldierCount = 1
    state.enemies.push(enemy({ id: 1, distance: 30 }), enemy({ id: 2, x: 0.3, distance: 30 }), enemy({ id: 3, x: 0.9, distance: 30 }))

    play(state, 0.8, () => 0)
    const isHurt = state.enemies.map(({ health }) => health < 1000)

    expect(isHurt).toEqual([true, true, false])
  })
})

describe('bosses', () => {
  const bossAt = (bossName: Enemy['bossName'], age: number) => enemy({ kind: 'boss', bossName, distance: 60, age })

  test('the golem takes no damage behind its shield', () => {
    const state = createGameState([])
    const golem = bossAt('golem', 0)
    state.enemies.push(golem)

    play(state, 1.7, () => 0)

    expect(golem.health).toBe(1000)
  })

  test('the golem takes damage once its shield is down', () => {
    const state = createGameState([])
    const golem = bossAt('golem', 0)
    state.enemies.push(golem)

    play(state, 4, () => 0)

    expect(golem.health).toBeLessThan(1000)
  })

  test('the spider calls zombies', () => {
    const state = createGameState([])
    state.enemies.push(bossAt('spider', 3.49))

    advanceGame(state, STEP_SECONDS, 0)
    const zombies = state.enemies.filter(({ kind }) => kind === 'zombie')

    expect(zombies).toHaveLength(6)
  })

  test('the slime of the toad flies through bullets and can be dodged', () => {
    const state = createGameState([])
    state.enemies.push(enemy({ kind: 'slime', distance: 30, health: 1 }))

    play(state, 2, () => 0.7)

    expect(state.soldierCount).toBe(3)
  })

  test('the slime of the toad ends a squad that stands still', () => {
    const state = createGameState([])
    state.enemies.push(enemy({ kind: 'slime', distance: 30, health: 1 }))

    play(state, 2, () => 0)

    expect(state.phase).toBe('lost')
  })
})

describe.each(LEVEL_NUMBERS)('level %i', (levelNumber) => {
  const { events } = LEVELS[levelNumber]

  test('good choices win in 60 to 90 seconds', () => {
    const state = play(createGameState(events), 120, steerWell)

    expect(state.phase).toBe('won')
    expect(state.time).toBeGreaterThan(60)
    expect(state.time).toBeLessThan(90)
  })

  test('standing still loses', () => {
    const state = play(createGameState(events), 120, () => 0)

    expect(state.phase).toBe('lost')
  })
})
