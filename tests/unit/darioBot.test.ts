import { describe, expect, test } from 'vitest'
import { GROUND_Y, PLAYER_WIDTH, TILE } from '../../src/darioGame/darioGame'
import { decideBotMove, type BotView } from '../../src/darioGame/darioBot'

/** A robot standing on flat ground at x 200, with nothing around unless a test adds it. */
function view(changes: Partial<BotView> = {}): BotView {
  return {
    left: 200,
    feet: GROUND_Y,
    width: PLAYER_WIDTH,
    onGround: true,
    enemyXs: [],
    bossBulletXs: [],
    goldBoxes: [],
    hasTile: (_x, y) => y >= GROUND_Y,
    ...changes,
  }
}

describe('Dario bot', () => {
  test('runs right on open ground without jumping or firing', () => {
    const move = decideBotMove(view())

    expect(move).toEqual({ direction: 1, jump: false, fire: false, sense: undefined })
  })

  test('jumps at a gap ahead', () => {
    const move = decideBotMove(view({ hasTile: (x, y) => y >= GROUND_Y && x < 200 + PLAYER_WIDTH }))

    expect(move.jump).toBe(true)
    expect(move.sense?.kind).toBe('gap')
  })

  test('jumps at a wall ahead', () => {
    const wallX = 200 + PLAYER_WIDTH + 40

    const move = decideBotMove(view({ hasTile: (x, y) => y >= GROUND_Y || x >= wallX }))

    expect(move.sense?.kind).toBe('wall')
  })

  test.each([
    ['jumps and fires at a near enemy', 100, { jump: true, fire: true, sense: { kind: 'enemy' } }],
    ['only fires at a far enemy', 300, { jump: false, fire: true }],
    ['ignores an enemy behind its front', -100, { jump: false, fire: false }],
  ])('%s', (_caseName, distanceFromFront, expectedMove) => {
    const enemyX = 200 + PLAYER_WIDTH + distanceFromFront

    const move = decideBotMove(view({ enemyXs: [enemyX] }))

    expect(move).toMatchObject(expectedMove)
  })

  test('jumps to hit a gold box just ahead', () => {
    // The box at column 4 has its middle at x 324, 45 pixels ahead of a robot whose middle is at 279.
    const left = 4.5 * TILE - 45 - PLAYER_WIDTH / 2

    const move = decideBotMove(view({ left, goldBoxes: [{ column: 4, row: 10 }] }))

    expect(move.sense?.kind).toBe('box')
  })

  test('does not sense obstacles in the air', () => {
    const move = decideBotMove(view({ onGround: false, enemyXs: [200 + PLAYER_WIDTH + 100] }))

    expect(move.jump).toBe(false)
  })

  test.each([
    ['stops near a living boss', 200, 0],
    ['keeps running towards a far boss', 600, 1],
  ])('%s', (_caseName, distanceFromFront, expectedDirection) => {
    const bossX = 200 + PLAYER_WIDTH + distanceFromFront

    const move = decideBotMove(view({ bossX }))

    expect(move.direction).toBe(expectedDirection)
  })

  test('jumps the coming shots of the boss', () => {
    const front = 200 + PLAYER_WIDTH

    const move = decideBotMove(view({ bossX: front + 600, bossBulletXs: [front + 50] }))

    expect(move.jump).toBe(true)
  })
})
