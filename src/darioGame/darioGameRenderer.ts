import {
  BARRIER_X, BOSS_BULLET_RADIUS, BOSS_HEALTH, BOSS_HEIGHT, BOSS_WIDTH, BULLET_RADIUS, CASTLE_X, COLUMNS, ENEMY_HEIGHT, ENEMY_WIDTH, FLAG_X, FRAMES_PER_SECOND, GROUND_Y, isHurtBlinking, ITEM_SIZE,
  PLAYER_WIDTH, playerHeight, ROWS, TILE, tileAt, type Boss, type Bullet, type Enemy, type Game, type GameEvent, type Item, type Level,
  type Tile,
} from './darioGame.ts'
import type { Dictionary } from '../i18n.ts'

export const CANVAS_WIDTH = 1080
export const CANVAS_HEIGHT = 1920

export type GameMode = 'bot' | 'player'
type Context = CanvasRenderingContext2D

export const GAME_TOP = 330
export const VIEW_WIDTH = 800
export const SKY_CROP = 4 * TILE
export const ZOOM = CANVAS_WIDTH / VIEW_WIDTH
export const WORLD_HEIGHT = ROWS * TILE
export const GAME_HEIGHT = Math.floor((WORLD_HEIGHT - SKY_CROP) * ZOOM)
export const GAME_BOTTOM = GAME_TOP + GAME_HEIGHT

export const NAVY = 'rgb(20, 20, 43)'
export const ORANGE = 'rgb(255, 140, 66)'
export const TEAL = 'rgb(46, 196, 182)'
export const CREAM = 'rgb(255, 244, 230)'
const VISOR = 'rgb(27, 31, 59)'
export const GLOW = 'rgb(140, 255, 240)'
const FULL_CIRCLE = Math.PI * 2

// The bot always plays the same way, so its captions (text.darioGame.captions) start at fixed frames.
export const CAPTION_FRAMES: Record<Level, number[]> = {
  1: [0, 43, 108, 150, 166, 292, 366, 410, 444, 480],
  2: [0, 25, 89, 150, 181, 242, 296, 368, 402, 490],
  3: [0, 31, 64, 92, 124, 166, 200, 252, 299, 353, 409, 424, 923, 994],
}

export const POINTS: Partial<Record<GameEvent['kind'], string>> = { stomp: '+100', shot: '+100', box: '+200', grow: '+500', flower: '+500', bossDown: '+1000' }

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

export const font = (weight: number, size: number) => `${weight} ${size}px Inter, system-ui, sans-serif`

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

function label(context: Context, text: string, x: number, y: number, fontValue: string, color: string, align: CanvasTextAlign = 'center') {
  context.font = fontValue
  context.textAlign = align
  context.textBaseline = 'middle'
  context.fillStyle = color
  context.fillText(text, x, y, CANVAS_WIDTH - 80)
}

export function outlinedLabel(context: Context, text: string, x: number, y: number, fontValue: string, color: string, outline: string, outlineWidth: number) {
  context.font = fontValue
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.lineJoin = 'round'
  context.lineWidth = outlineWidth * 2
  context.strokeStyle = outline
  context.strokeText(text, x, y, CANVAS_WIDTH - 80)
  label(context, text, x, y, fontValue, color)
}

export function easeOutBack(progress: number) {
  const overshoot = 1.70158
  return 1 + (overshoot + 1) * (progress - 1) ** 3 + overshoot * (progress - 1) ** 2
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

export const CLOUDS_WIDTH = 3000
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

function fillShifted(context: Context, path: Path2D, offset: number, color: string) {
  context.save()
  context.translate(-offset, 0)
  context.fillStyle = color
  context.fill(path)
  context.restore()
}

function drawBackground(context: Context, frame: number, camera: number, level: Level) {
  const scenery = SCENERY[level]
  const sky = context.createLinearGradient(0, 0, 0, WORLD_HEIGHT)
  sky.addColorStop(0, scenery.skyTop)
  sky.addColorStop(1, scenery.skyBottom)
  context.fillStyle = sky
  context.fillRect(0, 0, VIEW_WIDTH, WORLD_HEIGHT)
  // Levels 1 and 3 have a low sun, level 2 a moon high up.
  const glowTop = level === 2 ? 330 : 520
  ellipse(context, [500, glowTop, 700, glowTop + 200], scenery.outerGlow)
  ellipse(context, [525, glowTop + 25, 675, glowTop + 175], scenery.innerGlow)

  const cloudOffset = Math.max(0, camera * 0.15 + frame * 0.5) % CLOUDS_WIDTH
  fillShifted(context, clouds, cloudOffset, scenery.clouds)
  fillShifted(context, clouds, cloudOffset - CLOUDS_WIDTH, scenery.clouds)
  fillShifted(context, farHills, camera * 0.3, scenery.farHills)
  fillShifted(context, nearHills, camera * 0.5, scenery.nearHills)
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

function drawTiles(context: Context, game: Game, camera: number) {
  for (const tile of game.tiles.values()) {
    const x = tile.column * TILE
    if (x + TILE < camera || x > camera + VIEW_WIDTH) {
      continue
    }
    const bumpAge = game.frame - (tile.bumpFrame ?? -99)
    const bump = bumpAge < 8 ? 14 * Math.sin((Math.PI * bumpAge) / 8) : 0
    context.save()
    context.translate(x, tile.row * TILE - bump)
    drawTileShape(context, tile.kind, !tileAt(game, x, (tile.row - 1) * TILE))
    context.restore()
  }
}

function drawFlag(context: Context, game: Game) {
  rectangle(context, [FLAG_X - 5, 4 * TILE, FLAG_X + 5, GROUND_Y], 0, 'rgb(230, 230, 240)')
  ellipse(context, [FLAG_X - 14, 4 * TILE - 26, FLAG_X + 14, 4 * TILE + 2], ORANGE)
  const top = 4 * TILE + 10
  const finished = game.endFrame !== undefined && game.phase !== 'lost'
  const y = finished ? Math.min(top + (game.frame - game.endFrame!) * 9, 13 * TILE - 60) : top
  const wave = 6 * Math.sin(game.frame / 4)
  polygon(context, [[FLAG_X - 5, y], [FLAG_X - 100, y + 30 + wave], [FLAG_X - 5, y + 64]], TEAL)
  ellipse(context, [FLAG_X - 52, y + 20, FLAG_X - 30, y + 42], CREAM)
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

function drawBarrier(context: Context, frame: number) {
  const flicker = 0.55 + 0.25 * Math.sin(frame / 3)
  rectangle(context, [BARRIER_X - 6, 6 * TILE, BARRIER_X + 6, GROUND_Y], 6, `rgba(255, 90, 140, ${flicker})`)
  line(context, [BARRIER_X, 6 * TILE, BARRIER_X, GROUND_Y], 'rgb(255, 220, 235)', 2)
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

function drawBotSenses(context: Context, game: Game, text: Dictionary) {
  if (game.phase === 'run') {
    const y = game.y + playerHeight(game) * 0.35
    for (let i = 0; i < 6; i++) {
      const x = game.x + PLAYER_WIDTH + 4 + i * 22
      line(context, [x, y, x + 10, y], GLOW, 3)
    }
  }
  for (const { frame, kind, x, y } of game.senses) {
    const age = game.frame - frame
    if (age >= 14) {
      continue
    }
    const radius = 50 - age * 1.2
    for (const [sideX, sideY] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const cornerX = x + sideX * radius
      const cornerY = y + sideY * radius
      line(context, [cornerX, cornerY, cornerX - sideX * 18, cornerY], 'rgb(255, 80, 80)', 6)
      line(context, [cornerX, cornerY, cornerX, cornerY - sideY * 18], 'rgb(255, 80, 80)', 6)
    }
    const name = text.darioGame.senses[kind]
    outlinedLabel(context, name, x, y - radius - 26, font(800, 28), 'rgb(255, 230, 230)', 'rgb(120, 0, 0)', 4)
  }
}

function drawWorld(context: Context, game: Game, text: Dictionary, mode: GameMode) {
  const { frame } = game
  const camera = Math.max(0, Math.min(game.x - 260, COLUMNS * TILE - VIEW_WIDTH))
  context.save()
  context.beginPath()
  context.rect(0, GAME_TOP, CANVAS_WIDTH, GAME_HEIGHT)
  context.clip()
  context.translate(0, GAME_TOP)
  context.scale(ZOOM, ZOOM)
  context.translate(0, -SKY_CROP)
  drawBackground(context, frame, camera, game.level)

  context.translate(-camera, 0)
  drawCastle(context)
  drawTiles(context, game, camera)
  drawFlag(context, game)
  if (game.boss && game.boss.defeatedFrame === undefined) {
    drawBarrier(context, frame)
  }
  for (const coin of game.coins) {
    if (!coin.taken) {
      drawCoin(context, coin.x, coin.y, frame)
    }
  }
  for (const event of game.events) {
    const age = frame - event.frame
    if (event.kind === 'box' && age < 22) {
      drawCoin(context, event.x, event.y - 30 - age * 7 + 0.3 * age * age, frame * 3)
    }
    if (event.kind === 'clash' && age < 8) {
      const radius = 10 + age * 4
      ellipse(context, [event.x - radius, event.y - radius, event.x + radius, event.y + radius], `rgba(255, 240, 220, ${1 - age / 8})`)
    }
  }
  for (const item of game.items) {
    drawItem(context, item, frame)
  }
  for (const enemy of game.enemies) {
    drawEnemy(context, enemy, frame)
  }
  for (const bullet of game.bullets) {
    drawBullet(context, bullet)
  }
  if (game.boss) {
    drawBoss(context, game.boss, frame)
  }
  for (const bullet of game.bossBullets) {
    drawBossBullet(context, bullet.x, bullet.y, frame)
  }
  if (mode === 'bot') {
    drawBotSenses(context, game, text)
  }
  if (game.phase !== 'done') {
    drawPlayer(context, game)
  }
  for (const event of game.events) {
    const age = frame - event.frame
    const points = POINTS[event.kind]
    if (!points || age >= 24) {
      continue
    }
    outlinedLabel(context, points, event.x, event.y - 40 - age * 3, font(900, 36), 'white', NAVY, 5)
  }
  context.restore()
}

// ---------- overlays ----------

const seconds = (frame: number) => `${(Math.max(0, frame) / FRAMES_PER_SECOND).toFixed(1)}s`

function drawStatusBar(context: Context, game: Game, text: Dictionary) {
  const middle = GAME_TOP + 52
  rectangle(context, [24, GAME_TOP + 18, CANVAS_WIDTH - 24, GAME_TOP + 86], 34, 'rgba(20, 20, 43, 0.67)')
  label(context, `${text.darioGame.score} ${String(game.score).padStart(5, '0')}`, 60, middle, font(800, 34), 'white', 'left')
  ellipse(context, [448, middle - 16, 480, middle + 16], 'rgb(255, 204, 0)', 'rgb(200, 140, 0)', 3)
  label(context, `× ${game.coinCount}`, 492, middle, font(800, 34), 'white', 'left')
  label(context, seconds(game.endFrame ?? game.frame), CANVAS_WIDTH - 60, middle, font(800, 34), GLOW, 'right')
}

function drawFinishBanner(context: Context, game: Game, text: Dictionary) {
  if (game.endFrame === undefined || game.phase === 'lost') {
    return
  }
  const age = game.frame - game.endFrame
  if (age < 20) {
    return
  }
  const progress = Math.min(1, (age - 19) / 12)
  context.fillStyle = `rgba(20, 20, 43, ${0.43 * progress})`
  context.fillRect(0, GAME_TOP, CANVAS_WIDTH, GAME_HEIGHT)
  const size = Math.max(10, 110 * easeOutBack(progress))
  outlinedLabel(context, text.darioGame.completed, CANVAS_WIDTH / 2, GAME_TOP + 330, font(900, size), 'rgb(255, 214, 120)', NAVY, 10)

  if (age < 36) {
    return
  }
  const cardProgress = Math.min(1, (age - 36) / 10)
  const cardTop = GAME_TOP + 440 + 30 * (1 - cardProgress)
  const statistics = [
    [seconds(game.endFrame), text.darioGame.time],
    [String(game.coinCount), text.darioGame.coins],
    [String(game.stompCount), text.darioGame.enemies],
  ]
  context.save()
  context.globalAlpha = cardProgress
  rectangle(context, [140, cardTop, CANVAS_WIDTH - 140, cardTop + 240], 36, 'rgba(255, 244, 230, 0.92)')
  for (const [i, [value, name]] of statistics.entries()) {
    const x = 140 + ((CANVAS_WIDTH - 280) * (i + 0.5)) / statistics.length
    label(context, value, x, cardTop + 95, font(900, 72), NAVY)
    label(context, name, x, cardTop + 170, font(700, 40), 'rgb(110, 90, 120)')
  }
  context.restore()
}

function currentCaption(game: Game, text: Dictionary, mode: GameMode): { caption: string; startFrame: number } {
  if (mode === 'bot') {
    const captionFrames = CAPTION_FRAMES[game.level]
    const index = Math.max(0, captionFrames.findLastIndex((frame) => frame <= game.frame))
    return { caption: text.darioGame.captions[game.level][index], startFrame: captionFrames[index] }
  }
  if (game.endFrame === undefined) {
    return { caption: text.darioGame.playerCaption, startFrame: 0 }
  }
  const caption = game.phase === 'lost' ? text.darioGame.lostCaption : text.darioGame.finishedCaption
  return { caption, startFrame: game.endFrame }
}

function drawCaption(context: Context, game: Game, text: Dictionary, mode: GameMode) {
  const { caption, startFrame } = currentCaption(game, text, mode)
  const progress = Math.max(0, Math.min(1, (game.frame - startFrame) / 8))
  const scale = 0.8 + 0.2 * easeOutBack(progress)
  context.save()
  context.translate(CANVAS_WIDTH / 2, 1690)
  context.scale(scale, scale)
  context.font = font(900, 58)
  const halfWidth = Math.min(context.measureText(caption).width, CANVAS_WIDTH - 80) / 2
  const left = -halfWidth - 36
  rectangle(context, [left, -70, -left, 70], 40, CREAM)
  rectangle(context, [left, -40, left + 12, 40], 6, ORANGE)
  label(context, caption, 0, 0, font(900, 58), NAVY)
  context.restore()
}

export interface DrawSettings {
  showCaption: boolean
  /** Shown in the heading while the visitor plays; empty for no name. */
  playerName: string
}

export function drawGame(context: Context, game: Game, text: Dictionary, mode: GameMode, { showCaption, playerName }: DrawSettings) {
  context.fillStyle = NAVY
  context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
  drawWorld(context, game, text, mode)
  drawStatusBar(context, game, text)
  drawFinishBanner(context, game, text)

  let title = text.darioGame.botHeading
  if (mode === 'player') {
    const name = playerName.trim().toLocaleUpperCase(text.locale)
    title = name ? text.darioGame.namedPlayerHeading.replace('{name}', name) : text.darioGame.playerHeading
  }
  label(context, title, CANVAS_WIDTH / 2, 130, font(900, 74), 'white')
  label(context, text.darioGame.levels[game.level], CANVAS_WIDTH / 2, 218, font(700, 38), ORANGE)
  context.fillStyle = ORANGE
  context.fillRect(0, GAME_TOP - 6, CANVAS_WIDTH, 6)
  context.fillRect(0, GAME_BOTTOM, CANVAS_WIDTH, 6)
  if (showCaption) {
    drawCaption(context, game, text, mode)
  }
}
