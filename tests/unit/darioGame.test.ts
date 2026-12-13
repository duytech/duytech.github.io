import { describe, expect, test } from 'vitest'
import {
  BARRIER_X, BIG_PLAYER_HEIGHT, BOSS_HEALTH, BOSS_HEIGHT, createGame, GROUND_Y, isRunOver, stepGame, TILE, type Controls, type Game,
} from '../../src/darioGame/darioGame'

function run(game: Game, controls: Controls, steps: number) {
  for (let i = 0; i < steps; i++) {
    stepGame(game, controls)
  }
  return game
}

const framesOf = (game: Game, kind: string) => game.events.filter((event) => event.kind === kind).map((event) => event.frame)
const idle = { left: false, right: false, jump: false, fire: false }

// Expected values come from running the original Python simulation (sim.py).
describe('bot', () => {
  test('plays exactly like the Python version', () => {
    const game = run(createGame(), 'bot', 600)
    expect(framesOf(game, 'jump')).toEqual([43, 74, 113, 150, 214, 245, 299, 336, 392, 414, 446])
    expect(framesOf(game, 'coin')).toEqual([12, 21, 30, 57, 66, 120, 120, 129, 284, 306, 309, 318, 449, 450])
    expect(framesOf(game, 'box')).toEqual([157])
    expect(framesOf(game, 'stomp')).toEqual([168, 368])
    expect(framesOf(game, 'flag')).toEqual([480])
    expect(framesOf(game, 'enter')).toEqual([559])
    expect(game).toMatchObject({ phase: 'done', score: 1900, coinCount: 15, stompCount: 2 })
  })

  test.each([
    [43, 496, 917.6],
    [100, 952, 648.8],
    [300, 2552, 892.8],
    [400, 3305.99, 764],
    [599, 4248, 944],
  ])('position at frame %i', (frame, x, y) => {
    const game = run(createGame(), 'bot', frame + 1)
    expect(game.x).toBeCloseTo(x, 2)
    expect(game.y).toBeCloseTo(y, 2)
  })

  test('the run is over after 20 seconds', () => {
    const game = run(createGame(), 'bot', 599)
    expect(isRunOver(game)).toBe(false)
    expect(isRunOver(run(game, 'bot', 1))).toBe(true)
  })
})

describe('bot on level 2', () => {
  test('reaches the castle', () => {
    const game = run(createGame(2), 'bot', 570)
    expect(framesOf(game, 'jump')).toEqual([25, 47, 89, 125, 181, 211, 242, 296, 330, 368, 402, 424, 456])
    expect(framesOf(game, 'box')).toEqual([188])
    expect(framesOf(game, 'stomp')).toEqual([157])
    expect(framesOf(game, 'flag')).toEqual([490])
    expect(framesOf(game, 'enter')).toEqual([569])
    expect(game).toMatchObject({ level: 2, phase: 'done', score: 1850, coinCount: 16, stompCount: 1 })
  })
})

describe('bot on level 3', () => {
  test('grows, gets the flower, beats the boss and reaches the castle', () => {
    const game = run(createGame(3), 'bot', 1046)
    expect(framesOf(game, 'jump')).toEqual([31, 92, 166, 205, 236, 299, 381, 880])
    expect(framesOf(game, 'grow')).toEqual([64])
    expect(framesOf(game, 'flower')).toEqual([200])
    expect(framesOf(game, 'shot')).toEqual([252])
    expect(framesOf(game, 'stomp')).toEqual([124])
    expect(framesOf(game, 'clash')).toHaveLength(58)
    expect(framesOf(game, 'bossHit')).toEqual([409, 414, 471, 879, 886, 900, 905, 908, 922, 923])
    expect(framesOf(game, 'bossDown')).toEqual([923])
    expect(framesOf(game, 'hurt')).toEqual([])
    expect(framesOf(game, 'flag')).toEqual([994])
    expect(framesOf(game, 'enter')).toEqual([1045])
    expect(game).toMatchObject({ level: 3, phase: 'done', power: 'flower', score: 3400 })
  })
})

/** A robot with a power, standing on the ground at the given column. */
function poweredGame(power: Game['power'], column: number) {
  const game = createGame()
  game.power = power
  game.x = column * TILE
  game.y = GROUND_Y - BIG_PLAYER_HEIGHT
  return game
}

describe('power-ups', () => {
  test('the mushroom makes the robot big without lifting its feet', () => {
    const game = createGame(3)
    game.items.push({ kind: 'mushroom', x: game.x + 27, y: GROUND_Y, verticalSpeed: 0, landed: true })
    run(game, idle, 1)
    expect(game.power).toBe('big')
    expect(game.y + BIG_PLAYER_HEIGHT).toBe(GROUND_Y)
    expect(game.items).toEqual([])
  })

  test('the mushroom pops out of its box and lands ahead', () => {
    const game = createGame(3)
    game.x = 5.6 * TILE
    run(game, { ...idle, jump: true }, 1)
    run(game, idle, 60)
    expect(game.items).toMatchObject([{ kind: 'mushroom', landed: true, y: GROUND_Y }])
    expect(game.items[0].x).toBeGreaterThan(7 * TILE)
  })

  test('a big robot shrinks instead of losing, then blinks safely', () => {
    const game = poweredGame('big', 22)
    run(game, { ...idle, right: true }, 40)
    expect(game.phase).toBe('run')
    expect(game.power).toBe('small')
    expect(game.y + 64).toBe(GROUND_Y)
    expect(framesOf(game, 'hurt')).toHaveLength(1)
  })

  test('a robot with the flower only loses the flower', () => {
    const game = poweredGame('flower', 22)
    run(game, { ...idle, right: true }, 40)
    expect(game).toMatchObject({ phase: 'run', power: 'big' })
  })

  test('the flower shoots a bouncing bullet that defeats an enemy', () => {
    const game = poweredGame('flower', 19)
    run(game, { ...idle, fire: true }, 1)
    expect(game.bullets).toHaveLength(1)
    let bounced = false
    for (let i = 0; i < 30 && game.bullets.length; i++) {
      run(game, idle, 1)
      if (game.bullets.length && game.bullets[0].verticalSpeed < 0) {
        bounced = true
      }
    }
    expect(bounced).toBe(true)
    expect(framesOf(game, 'shot')).toHaveLength(1)
    expect(game.stompCount).toBe(1)
  })

  test('cannot shoot without the flower', () => {
    const game = run(createGame(), { ...idle, fire: true }, 20)
    expect(game.bullets).toEqual([])
    expect(framesOf(game, 'shoot')).toEqual([])
  })
})

/** Level 3 with the boss held still and quiet, so a test can control one thing at a time. */
function calmBossGame() {
  const game = createGame(3)
  Object.assign(game.boss!, { speed: 0, jumpFrame: 10_000, shootFrame: 10_000 })
  return game
}

describe('boss', () => {
  test('cannot be stomped: landing on it hurts the robot', () => {
    const game = calmBossGame()
    const boss = game.boss!
    Object.assign(game, { power: 'big', x: boss.x + 30, y: boss.y - BOSS_HEIGHT - BIG_PLAYER_HEIGHT - 4, verticalSpeed: 10, onGround: false })
    run(game, idle, 3)
    expect(game.power).toBe('small')
    expect(boss.health).toBe(BOSS_HEALTH)
    expect(framesOf(game, 'hurt')).toHaveLength(1)
  })

  test('ten bullets defeat it', () => {
    const game = calmBossGame()
    Object.assign(game, { power: 'flower', x: 46 * TILE, y: GROUND_Y - BIG_PLAYER_HEIGHT })
    run(game, { ...idle, fire: true }, 400)
    expect(framesOf(game, 'bossHit')).toHaveLength(10)
    expect(framesOf(game, 'bossDown')).toHaveLength(1)
    expect(game.score).toBe(1000)
  })

  test('its shots hurt the robot', () => {
    const game = createGame(3)
    Object.assign(game, { power: 'big', x: 46 * TILE, y: GROUND_Y - BIG_PLAYER_HEIGHT })
    // Long enough for the first shot to land, short enough to stay inside the safe blinking time after it.
    run(game, idle, 45)
    expect(framesOf(game, 'bossShoot').length).toBeGreaterThan(0)
    expect(game).toMatchObject({ phase: 'run', power: 'small' })
  })

  test('a barrier keeps the robot from the flag until the boss is down', () => {
    const game = calmBossGame()
    Object.assign(game.boss!, { x: 44 * TILE, minX: 44 * TILE, maxX: 44 * TILE })
    game.x = 52 * TILE
    run(game, { ...idle, right: true }, 60)
    expect(game.phase).toBe('run')
    expect(game.x + 54).toBeLessThanOrEqual(BARRIER_X)
    game.boss!.defeatedFrame = game.frame
    run(game, { ...idle, right: true }, 30)
    expect(game.phase).not.toBe('run')
  })
})

describe('bullets', () => {
  test('a robot bullet and a boss shot that meet wipe each other out', () => {
    const game = createGame(3)
    game.bullets.push({ x: 45 * TILE, y: GROUND_Y - 40, horizontalSpeed: 14, verticalSpeed: 0, bornFrame: 0 })
    game.bossBullets.push({ x: 45 * TILE + 60, y: GROUND_Y - 40, bornFrame: 0 })
    // 60 pixels apart and closing 28 a step: still apart after one step, touching after two.
    run(game, idle, 1)
    expect(framesOf(game, 'clash')).toEqual([])
    run(game, idle, 1)
    expect(game.bullets).toEqual([])
    expect(game.bossBullets).toEqual([])
    expect(framesOf(game, 'clash')).toHaveLength(1)
  })
})

describe('player', () => {
  test('stands still without input', () => {
    const game = run(createGame(), idle, 300)
    expect(game).toMatchObject({ phase: 'run', x: 2 * TILE, onGround: true })
  })

  test('is blocked by the first pillar', () => {
    const game = run(createGame(), { ...idle, right: true }, 200)
    expect(game.x + 54).toBeCloseTo(9 * TILE, 1)
  })

  test('cannot leave the level on the left', () => {
    expect(run(createGame(), { ...idle, left: true }, 100).x).toBe(0)
  })

  test('is blocked by a wall on the left', () => {
    const game = createGame()
    game.x = 12 * TILE
    run(game, { ...idle, left: true }, 60)
    expect(game.x).toBeCloseTo(11 * TILE, 1)
  })

  test('loses by falling into a gap', () => {
    const game = createGame()
    game.x = 13 * TILE
    run(game, { ...idle, right: true }, 60)
    expect(game.phase).toBe('lost')
    expect(isRunOver(game)).toBe(false)
    expect(isRunOver(run(game, idle, 45))).toBe(true)
  })

  test('falls into the first gap of level 2', () => {
    const game = createGame(2)
    game.x = 10 * TILE
    run(game, { ...idle, right: true }, 60)
    expect(game.phase).toBe('lost')
  })

  test('loses by touching an enemy from the side', () => {
    const game = createGame()
    game.x = 22 * TILE
    run(game, { ...idle, right: true }, 40)
    expect(game.phase).toBe('lost')
    expect(game.stompCount).toBe(0)
  })
})
