// The shapes the asset export draws into the PNG files in public/dario. Nothing here ships with the site.
import {
  BOSS_BULLET_RADIUS, BOSS_HEALTH, BOSS_HEIGHT, BOSS_WIDTH, BULLET_RADIUS, CASTLE_X, ENEMY_HEIGHT, ENEMY_WIDTH, GROUND_Y, isHurtBlinking,
  ITEM_SIZE, PLAYER_WIDTH, playerHeight, TILE, type Boss, type Bullet, type Enemy, type Game, type Item, type Level, type Tile,
} from '../../src/darioGame/darioGame.ts'
import { GLOW, NAVY, WORLD_HEIGHT } from '../../src/darioPhaser/darioLayout.ts'

type Context = CanvasRenderingContext2D

export const ORANGE = 'rgb(255, 140, 66)'
export const TEAL = 'rgb(46, 196, 182)'
export const CREAM = 'rgb(255, 244, 230)'
const VISOR = 'rgb(27, 31, 59)'
const FULL_CIRCLE = Math.PI * 2

export const SCENERY: Record<Level, { skyTop: string; skyBottom: string; outerGlow: string; innerGlow: string; clouds: string; farHills: string; nearHills: string }> = {
  1: {
    skyTop: 'rgb(88, 62, 140)',
    skyBottom: 'rgb(255, 176, 120)',
    outerGlow: 'rgb(255, 214, 140)',
    innerGlow: 'rgb(255, 230, 170)',
    clouds: 'rgba(255, 236, 222, 0.78)',
    farHills: 'rgb(196, 112, 140)',
    nearHills: 'rgb(150, 82, 120)',
  },
  2: {
    skyTop: 'rgb(10, 14, 40)',
    skyBottom: 'rgb(52, 60, 120)',
    outerGlow: 'rgb(200, 210, 240)',
    innerGlow: 'rgb(240, 244, 255)',
    clouds: 'rgba(170, 180, 220, 0.35)',
    farHills: 'rgb(44, 52, 100)',
    nearHills: 'rgb(28, 34, 72)',
  },
  3: {
    skyTop: 'rgb(60, 12, 20)',
    skyBottom: 'rgb(230, 90, 40)',
    outerGlow: 'rgb(255, 120, 60)',
    innerGlow: 'rgb(255, 190, 100)',
    clouds: 'rgba(70, 30, 30, 0.55)',
    farHills: 'rgb(96, 30, 30)',
    nearHills: 'rgb(52, 16, 20)',
  },
}

// ---------- shape helpers: all take left, top, right, bottom like the original drawing code ----------

type Box = [left: number, top: number, right: number, bottom: number]

/** Fills and outlines the current path. */
function paint(context: Context, fill: string, outline?: string, lineWidth = 0) {
  context.fillStyle = fill
  context.fill()
  if (!outline) {
    return
  }
  context.strokeStyle = outline
  context.lineWidth = lineWidth
  context.stroke()
}

export function ellipse(context: Context, [left, top, right, bottom]: Box, fill: string, outline?: string, lineWidth = 0) {
  const inset = lineWidth / 2
  context.beginPath()
  context.ellipse(
    (left + right) / 2, (top + bottom) / 2,
    Math.max(0, (right - left) / 2 - inset), Math.max(0, (bottom - top) / 2 - inset),
    0, 0, FULL_CIRCLE,
  )
  paint(context, fill, outline, lineWidth)
}

export function rectangle(context: Context, [left, top, right, bottom]: Box, radius: number, fill: string, outline?: string, lineWidth = 0) {
  const inset = lineWidth / 2
  context.beginPath()
  context.roundRect(left + inset, top + inset, right - left - lineWidth, bottom - top - lineWidth, radius)
  paint(context, fill, outline, lineWidth)
}

export function polygon(context: Context, points: [number, number][], fill: string, outline?: string, lineWidth = 0) {
  context.beginPath()
  for (const [x, y] of points) {
    context.lineTo(x, y)
  }
  context.closePath()
  paint(context, fill, outline, lineWidth)
}

export function line(context: Context, [left, top, right, bottom]: Box, color: string, lineWidth: number) {
  context.beginPath()
  context.moveTo(left, top)
  context.lineTo(right, bottom)
  context.strokeStyle = color
  context.lineWidth = lineWidth
  context.stroke()
}

// ---------- background ----------

function createHills(phases: number[], base: number, amplitude: number, period: number, width: number) {
  const path = new Path2D()
  path.moveTo(0, WORLD_HEIGHT)
  for (let x = 0; x <= width; x += 8) {
    const wave =
      0.6 * Math.sin(x / period + phases[0]) +
      0.3 * Math.sin(x / (period * 0.43) + phases[1]) +
      0.1 * Math.sin(x / (period * 0.17) + phases[2])
    path.lineTo(x, base - amplitude * wave)
  }
  path.lineTo(width, WORLD_HEIGHT)
  path.closePath()
  return path
}

// The numbers below were produced by the original's seeded random generator, to keep the same scenery.
export const farHills = createHills([0.8438, 5.3219, 4.7965], 760, 90, 260, 3000)
export const nearHills = createHills([6.0039, 5.9524, 0.3551], 880, 70, 180, 3600)

const CLOUDS = [
  [1326, 157, 0.937], [197, 117, 1.193], [385, 267, 1.05], [2078, 189, 0.722], [1776, 294, 0.742],
  [371, 362, 0.955], [2316, 143, 1.268], [2583, 401, 1.05], [253, 375, 1.051], [203, 193, 0.728],
  [545, 228, 0.951], [2214, 140, 1.043], [2294, 172, 0.762], [2339, 407, 0.813],
]
export const clouds = new Path2D()
for (const [cloudX, cloudY, scale] of CLOUDS) {
  for (const [offsetX, offsetY, radius] of [[0, 0, 46], [50, -18, 56], [105, 0, 44], [52, 14, 50]]) {
    const x = cloudX + offsetX * scale
    const y = cloudY + offsetY * scale
    clouds.moveTo(x + radius * scale, y)
    clouds.arc(x, y, radius * scale, 0, FULL_CIRCLE)
  }
}

// ---------- world ----------

export function drawCastle(context: Context) {
  const wall = 'rgb(200, 160, 120)'
  const outline = 'rgb(120, 90, 60)'
  const opening = 'rgb(50, 30, 30)'
  const at = (column: number) => CASTLE_X + column * TILE
  rectangle(context, [CASTLE_X, 9 * TILE, at(4), GROUND_Y], 0, wall, outline, 5)
  for (let i = 0; i < 5; i++) {
    rectangle(context, [at(i * 0.8), 9 * TILE - 40, at(i * 0.8) + 40, 9 * TILE], 0, wall, outline, 4)
  }
  rectangle(context, [at(1.4), 11.6 * TILE, at(2.6), GROUND_Y], 0, opening)
  ellipse(context, [at(1.4), 11 * TILE, at(2.6), 12.2 * TILE], opening)
  rectangle(context, [at(0.4), 10 * TILE, at(0.9), 10.8 * TILE], 0, opening)
  rectangle(context, [at(3.1), 10 * TILE, at(3.6), 10.8 * TILE], 0, opening)
}

/** Draws one tile with its top left corner at 0, 0. */
export function drawTileShape(context: Context, kind: Tile['kind'], isTop: boolean) {
  // Ground and bricks are one pixel larger than a tile, so no seams show while the camera moves.
  const filled: Box = [0, 0, TILE + 1, TILE + 1]
  if (kind === 'ground') {
    rectangle(context, filled, 0, 'rgb(141, 90, 59)')
    const dots = isTop ? [[12, 36], [44, 52], [28, 62], [58, 30]] : [[18, 20], [50, 44], [30, 60], [60, 12]]
    for (const [x, y] of dots) {
      ellipse(context, [x - 4, y - 4, x + 4, y + 4], 'rgb(118, 72, 46)')
    }
    if (!isTop) {
      return
    }
    rectangle(context, [0, 0, TILE + 1, 20], 0, 'rgb(91, 186, 111)')
    rectangle(context, [0, 18, TILE + 1, 24], 0, 'rgb(66, 150, 88)')
    for (let x = 0; x < TILE; x += 18) {
      polygon(context, [[x, 20], [x + 9, 28], [x + 18, 20]], 'rgb(66, 150, 88)')
    }
  } else if (kind === 'pillar') {
    rectangle(context, [2, 2, 70, 70], 8, 'rgb(108, 117, 125)', 'rgb(73, 82, 90)', 4)
    line(context, [10, 12, 30, 12], 'rgb(148, 157, 165)', 4)
  } else if (kind === 'stair') {
    rectangle(context, [2, 2, 70, 70], 8, 'rgb(122, 106, 134)', 'rgb(87, 71, 99)', 4)
    line(context, [10, 12, 30, 12], 'rgb(162, 146, 174)', 4)
  } else if (kind === 'goldBox') {
    rectangle(context, [2, 2, 70, 70], 10, 'rgb(244, 180, 0)', 'rgb(176, 112, 0)', 5)
    polygon(context, [[36, 16], [54, 36], [36, 56], [18, 36]], 'rgb(255, 244, 200)', 'rgb(176, 112, 0)', 1)
  } else if (kind === 'usedBox') {
    rectangle(context, [2, 2, 70, 70], 10, 'rgb(150, 110, 70)', 'rgb(100, 70, 40)', 5)
  } else {
    const mortar = 'rgb(120, 54, 34)'
    rectangle(context, filled, 0, 'rgb(196, 98, 64)')
    for (const y of [0, 24, 48]) {
      line(context, [0, y, TILE, y], mortar, 3)
    }
    for (const [x, y] of [[36, 0], [18, 24], [54, 24], [36, 48]]) {
      line(context, [x, y, x, y + 24], mortar, 3)
    }
  }
}

export function drawCoin(context: Context, x: number, y: number, frame: number) {
  const halfWidth = Math.max(4, 22 * Math.abs(Math.cos(frame / 6 + x / 100)))
  ellipse(context, [x - halfWidth, y - 24, x + halfWidth, y + 24], 'rgb(255, 204, 0)', 'rgb(200, 140, 0)', 4)
  if (halfWidth > 10) {
    line(context, [x, y - 12, x, y + 12], 'rgb(255, 240, 160)', 4)
  }
}

export function drawEnemy(context: Context, enemy: Enemy, frame: number) {
  const { x } = enemy
  const body = 'rgb(123, 44, 191)'
  if (enemy.squashFrame !== undefined) {
    if (frame - enemy.squashFrame <= 18) {
      ellipse(context, [x, GROUND_Y - 16, x + ENEMY_WIDTH, GROUND_Y], body)
    }
    return
  }
  const top = GROUND_Y - ENEMY_HEIGHT + 3 * Math.sin(frame / 3)
  for (let i = 0; i < 5; i++) {
    const spikeX = x + 8 + i * 11
    polygon(context, [[spikeX, top + 14], [spikeX + 6, top - 4], [spikeX + 12, top + 14]], 'rgb(90, 24, 154)')
  }
  rectangle(context, [x, top, x + ENEMY_WIDTH, GROUND_Y - 6], 23, body)
  const look = enemy.speed < 0 ? -3 : 3
  for (const eyeX of [x + 20, x + 40]) {
    ellipse(context, [eyeX - 8, top + 18, eyeX + 8, top + 34], 'white')
    ellipse(context, [eyeX - 3 + look, top + 23, eyeX + 5 + look, top + 31], 'rgb(20, 20, 30)')
  }
  line(context, [x + 12, top + 14, x + 26, top + 20], 'rgb(40, 10, 70)', 4)
  line(context, [x + 48, top + 14, x + 34, top + 20], 'rgb(40, 10, 70)', 4)
  const step = (Math.floor(frame / 5) % 2) * 4
  ellipse(context, [x + 4 + step, GROUND_Y - 12, x + 24 + step, GROUND_Y], 'rgb(60, 16, 100)')
  ellipse(context, [x + 36 - step, GROUND_Y - 12, x + 56 - step, GROUND_Y], 'rgb(60, 16, 100)')
}

export function drawItem(context: Context, item: Item, frame: number) {
  const { x, y } = item
  const half = ITEM_SIZE / 2
  if (item.kind === 'mushroom') {
    rectangle(context, [x - 12, y - 26, x + 12, y], 6, CREAM, 'rgb(180, 160, 140)', 3)
    context.beginPath()
    context.ellipse(x, y - 24, half, half - 4, 0, Math.PI, FULL_CIRCLE)
    context.closePath()
    paint(context, TEAL, 'rgb(20, 120, 112)', 4)
    const glow = Math.floor(frame / 6) % 2 ? GLOW : 'white'
    for (const [dotX, dotY] of [[-12, -36], [8, -44], [16, -30]]) {
      ellipse(context, [x + dotX - 5, y + dotY - 5, x + dotX + 5, y + dotY + 5], glow)
    }
    return
  }
  line(context, [x, y, x, y - 30], 'rgb(66, 150, 88)', 6)
  polygon(context, [[x, y - 12], [x + 16, y - 26], [x + 4, y - 18]], 'rgb(91, 186, 111)')
  const sway = 0.2 * Math.sin(frame / 5)
  for (let i = 0; i < 5; i++) {
    const angle = sway + (i * FULL_CIRCLE) / 5
    const petalX = x + 14 * Math.cos(angle)
    const petalY = y - 40 + 14 * Math.sin(angle)
    ellipse(context, [petalX - 10, petalY - 10, petalX + 10, petalY + 10], ORANGE, 'rgb(190, 90, 30)', 2)
  }
  ellipse(context, [x - 9, y - 49, x + 9, y - 31], 'rgb(255, 214, 90)')
}

const BOSS_BODY = 'rgb(140, 28, 40)'
const BOSS_ARMOR = 'rgb(60, 20, 30)'

export function drawBoss(context: Context, boss: Boss, frame: number) {
  const { x } = boss
  const bottom = boss.y
  const top = bottom - BOSS_HEIGHT
  const defeated = boss.defeatedFrame !== undefined
  const flashing = boss.hitFrame !== undefined && frame - boss.hitFrame < 6
  const body = flashing ? 'white' : BOSS_BODY
  context.save()
  if (defeated) {
    // Spins away as it falls off the screen.
    context.translate(x + BOSS_WIDTH / 2, bottom - BOSS_HEIGHT / 2)
    context.rotate((frame - boss.defeatedFrame!) * 0.15)
    context.translate(-(x + BOSS_WIDTH / 2), -(bottom - BOSS_HEIGHT / 2))
  }
  for (const side of [0, 1]) {
    const hornX = side ? x + BOSS_WIDTH - 22 : x + 22
    const tipX = side ? x + BOSS_WIDTH + 6 : x - 6
    polygon(context, [[hornX - 12, top + 20], [tipX, top - 24], [hornX + 12, top + 16]], 'rgb(240, 220, 200)', BOSS_ARMOR, 3)
  }
  rectangle(context, [x, top + 8, x + BOSS_WIDTH, bottom - 10], 40, body, BOSS_ARMOR, 6)
  rectangle(context, [x + 16, top + 70, x + BOSS_WIDTH - 16, bottom - 18], 16, BOSS_ARMOR)
  for (const teethX of [x + 30, x + 50, x + 70, x + 90]) {
    polygon(context, [[teethX - 8, top + 70], [teethX, top + 84], [teethX + 8, top + 70]], 'white')
  }
  const glow = defeated ? 'rgb(90, 90, 90)' : 'rgb(255, 230, 80)'
  for (const eyeX of [x + 38, x + 82]) {
    ellipse(context, [eyeX - 12, top + 32, eyeX + 12, top + 54], glow, BOSS_ARMOR, 3)
  }
  const step = (Math.floor(frame / 6) % 2) * 6
  ellipse(context, [x + 6 + step, bottom - 18, x + 46 + step, bottom + 2], BOSS_ARMOR)
  ellipse(context, [x + BOSS_WIDTH - 46 - step, bottom - 18, x + BOSS_WIDTH - 6 - step, bottom + 2], BOSS_ARMOR)
  context.restore()
  if (defeated) {
    return
  }

  const barTop = top - 44
  const segment = (BOSS_WIDTH - 8) / BOSS_HEALTH
  rectangle(context, [x - 4, barTop - 4, x + BOSS_WIDTH + 4, barTop + 18], 6, NAVY)
  for (let i = 0; i < BOSS_HEALTH; i++) {
    const left = x + 4 + i * segment
    rectangle(context, [left, barTop, left + segment - 4, barTop + 14], 3, i < boss.health ? 'rgb(255, 80, 80)' : 'rgb(70, 50, 60)')
  }
}

export function drawBossBullet(context: Context, x: number, y: number, frame: number) {
  const pulse = 3 * Math.sin(frame / 2)
  ellipse(context, [x - BOSS_BULLET_RADIUS - pulse, y - BOSS_BULLET_RADIUS - pulse, x + BOSS_BULLET_RADIUS + pulse, y + BOSS_BULLET_RADIUS + pulse], 'rgba(200, 80, 255, 0.4)')
  ellipse(context, [x - BOSS_BULLET_RADIUS, y - BOSS_BULLET_RADIUS, x + BOSS_BULLET_RADIUS, y + BOSS_BULLET_RADIUS], 'rgb(170, 60, 230)', 'rgb(240, 200, 255)', 3)
}

export function drawBullet(context: Context, bullet: Bullet) {
  const { x, y } = bullet
  const back = -Math.sign(bullet.horizontalSpeed)
  for (const [i, alpha] of [0.35, 0.15].entries()) {
    const trailX = x + back * (i + 1) * 12
    ellipse(context, [trailX - 8, y - 8, trailX + 8, y + 8], `rgba(255, 160, 80, ${alpha})`)
  }
  ellipse(context, [x - BULLET_RADIUS, y - BULLET_RADIUS, x + BULLET_RADIUS, y + BULLET_RADIUS], ORANGE, 'rgb(255, 230, 160)', 4)
}

export function drawPlayer(context: Context, game: Game) {
  const { frame } = game
  if (isHurtBlinking(game) && Math.floor(frame / 3) % 2 === 0) {
    return
  }
  let scaleX = 1
  let scaleY = 1
  if (!game.onGround && game.phase === 'run') {
    scaleX = 0.9
    scaleY = 1.1
  }
  const landAge = frame - game.landFrame
  if (landAge < 5) {
    const squash = 0.18 * (1 - landAge / 5)
    scaleX = 1 + squash
    scaleY = 1 - squash
  }
  const height = playerHeight(game) * scaleY
  const left = (-PLAYER_WIDTH * scaleX) / 2
  const right = -left
  const top = -height
  const running = game.onGround && game.moving

  // Drawn around the middle of the feet, so facing left is a simple mirror.
  context.save()
  context.translate(game.x + PLAYER_WIDTH / 2, game.y + playerHeight(game))
  if (game.facingLeft) {
    context.scale(-1, 1)
  }
  for (const [i, footX] of [-15, 15].entries()) {
    const lift = running && Math.floor(frame / 3) % 2 === i ? 6 : 0
    ellipse(context, [footX - 13, -12 - lift, footX + 13, 2 - lift], VISOR)
  }
  // With the flower the body turns orange, so the player sees it can shoot.
  const hasFlower = game.power === 'flower'
  rectangle(context, [left, top + 6, right, -6], 20, hasFlower ? ORANGE : TEAL, hasFlower ? 'rgb(170, 80, 30)' : 'rgb(20, 120, 112)', 4)
  line(context, [0, top + 6, 6, top - 14], VISOR, 4)
  ellipse(context, [-2, top - 22, 14, top - 6], hasFlower ? TEAL : ORANGE)
  rectangle(context, [left + 8, top + 16, right - 4, top + 16 + height * 0.36], 10, VISOR)
  const eyeY = top + 16 + height * 0.18
  const blinking = frame % 75 < 4
  for (const eyeX of [2, 18]) {
    if (blinking) {
      line(context, [eyeX - 5, eyeY, eyeX + 5, eyeY], GLOW, 3)
    } else {
      ellipse(context, [eyeX - 5, eyeY - 6, eyeX + 5, eyeY + 6], GLOW)
    }
  }
  ellipse(context, [-7, -26, 7, -12], Math.floor(frame / 8) % 2 ? ORANGE : 'rgb(255, 200, 150)')
  context.restore()
}
