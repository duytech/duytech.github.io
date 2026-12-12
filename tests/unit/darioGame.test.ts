import { describe, expect, test } from 'vitest'
import { createGame, isRunOver, stepGame, TILE, type Controls, type Game } from '../../src/darioGame'

function run(game: Game, controls: Controls, steps: number) {
  for (let i = 0; i < steps; i++) stepGame(game, controls)
  return game
}

const framesOf = (game: Game, kind: string) => game.events.filter((event) => event.kind === kind).map((event) => event.frame)
const idle = { left: false, right: false, jump: false }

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
