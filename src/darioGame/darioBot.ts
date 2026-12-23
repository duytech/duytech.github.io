// The bot: decides from plain numbers when to run, jump and shoot, so it can be tested without Phaser.
import {
  BOT_BOSS_DISTANCE, BOT_DODGE_DISTANCE, BOT_SHOOT_DISTANCE, ENEMY_HEIGHT, ENEMY_WIDTH, GROUND_Y, ROWS, TILE, type SenseKind,
} from './darioGame.ts'

export interface BotView {
  /** Left side of the robot's body. */
  left: number
  /** Bottom of the robot's body. */
  feet: number
  width: number
  onGround: boolean
  /** Left sides of the living enemies. */
  enemyXs: number[]
  /** Left side of the boss while it lives. */
  bossX?: number
  /** Middles of the boss shots. */
  bossBulletXs: number[]
  goldBoxes: { column: number; row: number }[]
  hasTile: (x: number, y: number) => boolean
}

export interface BotSense {
  kind: SenseKind
  x: number
  y: number
}

export interface BotMove {
  direction: number
  jump: boolean
  fire: boolean
  sense?: BotSense
}

/**
 * A pit has no ground at all below; a ledge with ground lower down is walked off, since a long jump off
 * a high ledge can land in the pit that follows it (level 2).
 */
function isPitAhead(view: BotView) {
  const front = view.left + view.width
  for (let y = view.feet + 4; y < ROWS * TILE; y += TILE) {
    if (view.hasTile(front + 6, y)) {
      return false
    }
  }

  return true
}

/** What the bot wants to jump for; later checks win over earlier ones. */
function senseObstacle(view: BotView): BotSense | undefined {
  const front = view.left + view.width
  const feet = view.feet
  let sense: BotSense | undefined

  if (isPitAhead(view)) {
    sense = { kind: 'gap', x: front + 6, y: feet + 4 }
  }
  for (let distance = 0; distance < 120; distance += 12) {
    if (view.hasTile(front + distance, feet - 10)) {
      sense = { kind: 'wall', x: front + distance, y: feet - 10 }
      break
    }
  }
  for (const enemyX of view.enemyXs) {
    const distance = enemyX - front
    const isNear = distance >= 0 && distance <= 170
    const isOnGroundLevel = Math.abs(GROUND_Y - feet) < 40
    if (isNear && isOnGroundLevel) {
      sense = { kind: 'enemy', x: enemyX + ENEMY_WIDTH / 2, y: GROUND_Y - ENEMY_HEIGHT / 2 }
    }
  }
  const middle = view.left + view.width / 2
  for (const box of view.goldBoxes) {
    const boxX = (box.column + 0.5) * TILE
    const distance = boxX - middle
    const height = feet - (box.row + 1) * TILE
    const isJustAhead = distance >= 38 && distance <= 56
    const isReachable = height > 0 && height < 260
    if (isJustAhead && isReachable) {
      sense = { kind: 'box', x: boxX, y: (box.row + 0.5) * TILE }
    }
  }

  return sense
}

export function decideBotMove(view: BotView): BotMove {
  const front = view.left + view.width
  const isAhead = (x: number, range: number) => x - front >= 0 && x - front <= range

  const sense = view.onGround ? senseObstacle(view) : undefined
  const bossBulletIsComing = view.bossBulletXs.some((x) => isAhead(x, BOT_DODGE_DISTANCE))
  const jump = sense !== undefined || (view.onGround && bossBulletIsComing)

  const enemyIsAhead = view.enemyXs.some((x) => isAhead(x, BOT_SHOOT_DISTANCE))
  const bossIsAhead = view.bossX !== undefined && isAhead(view.bossX, BOT_SHOOT_DISTANCE)
  const fire = enemyIsAhead || bossIsAhead

  // Keeps its distance from a living boss and shoots from there.
  const isCloseToBoss = view.bossX !== undefined && view.bossX - front < BOT_BOSS_DISTANCE
  const direction = isCloseToBoss ? 0 : 1

  return { direction, jump, fire, sense }
}
