import { describe, expect, test } from 'vitest'
import { GROUND_Y, PLAYER_WIDTH, TILE } from '../../src/darioGame/darioGame'
import { decideBotMove, type BotView } from '../../src/darioPhaser/darioBot'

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

describe('Phaser bot', () => {
  test('runs right on open ground without jumping or firing', () => {
    expect(decideBotMove(view())).toEqual({ direction: 1, jump: false, fire: false, sense: undefined })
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

  test('jumps at a near enemy and fires at a far one', () => {
    const front = 200 + PLAYER_WIDTH
    expect(decideBotMove(view({ enemyXs: [front + 100] }))).toMatchObject({ jump: true, fire: true, sense: { kind: 'enemy' } })
    expect(decideBotMove(view({ enemyXs: [front + 300] }))).toMatchObject({ jump: false, fire: true })
    expect(decideBotMove(view({ enemyXs: [front - 100] }))).toMatchObject({ jump: false, fire: false })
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

  test('stops near a living boss and jumps its coming shots', () => {
    const front = 200 + PLAYER_WIDTH
    expect(decideBotMove(view({ bossX: front + 200 })).direction).toBe(0)
    expect(decideBotMove(view({ bossX: front + 600 })).direction).toBe(1)
    expect(decideBotMove(view({ bossX: front + 600, bossBulletXs: [front + 50] })).jump).toBe(true)
  })
})
