// Draws every picture of the game in code. Standing figures touch the ground near the bottom of their picture.
import type Phaser from 'phaser'
import { BRIDGE_HALF_WIDTH, CANVAS_HEIGHT, CANVAS_WIDTH, projectToScreen } from './perspective.ts'

type Context = CanvasRenderingContext2D
type Point = [number, number]
/** The two pictures of a walk: left or right foot in front. */
type WalkStep = 0 | 1

interface Picture {
  width: number
  height: number
  draw: (context: Context) => void
  /** A dark line around the figure, so it stands out in a crowd. */
  outlined?: boolean
}

/** The end-to-end tests find the squad by this color, so the middle of each blue part stays unshaded. */
const SOLDIER_BLUE = '#2f6fed'
const DARK = '#1b1d2a'
const HORN = '#eadbb8'
const MONSTER_PURPLE = '#7a45c0'
const MONSTER_DARK_PURPLE = '#56309a'
const EYE_RED = '#e8362f'
const WHITE = '#ffffff'
const OUTLINE_WIDTH = 4

const ZOMBIE_LOOKS = [
  { skin: '#9dbb7f', shirt: '#8a5a48', trousers: '#3e4658' },
  { skin: '#8fae92', shirt: '#56708a', trousers: '#4a3d38' },
  { skin: '#b3b884', shirt: '#7b7f55', trousers: '#373a4a' },
]
export const ZOMBIE_LOOK_COUNT = ZOMBIE_LOOKS.length

// ---------- brushes ----------

/** Fills the current path, lit from the left. */
function fillLit(context: Context, color: string, left: number, width: number) {
  context.fillStyle = color
  context.fill()
  const light = context.createLinearGradient(left, 0, left + width, 0)
  light.addColorStop(0, 'rgb(255 255 255 / 0.35)')
  light.addColorStop(0.35, 'rgb(255 255 255 / 0)')
  light.addColorStop(0.6, 'rgb(10 10 40 / 0)')
  light.addColorStop(1, 'rgb(10 10 40 / 0.45)')
  context.fillStyle = light
  context.fill()
}

function fillBox(context: Context, color: string, x: number, y: number, width: number, height: number, radius = 0) {
  context.beginPath()
  context.roundRect(x, y, width, height, radius)
  fillLit(context, color, x, width)
}

/** A ball with a highlight on its upper left. */
function fillBall(context: Context, color: string, x: number, y: number, radius: number) {
  context.beginPath()
  context.arc(x, y, radius, 0, Math.PI * 2)
  context.fillStyle = color
  context.fill()
  const light = context.createRadialGradient(x - radius * 0.4, y - radius * 0.5, 0, x, y, radius)
  light.addColorStop(0, 'rgb(255 255 255 / 0.5)')
  light.addColorStop(0.45, 'rgb(255 255 255 / 0)')
  light.addColorStop(0.65, 'rgb(10 10 40 / 0)')
  light.addColorStop(1, 'rgb(10 10 40 / 0.45)')
  context.fillStyle = light
  context.fill()
}

function fillShape(context: Context, color: string | CanvasGradient, points: Point[]) {
  context.beginPath()
  for (const [x, y] of points) {
    context.lineTo(x, y)
  }
  context.closePath()
  context.fillStyle = color
  context.fill()
}

/** An arm or a leg: a thick round line with a lit side. */
function drawLimb(context: Context, color: string, points: Point[], thickness: number) {
  context.lineCap = 'round'
  context.lineJoin = 'round'
  const strokeLimb = (strokeColor: string, shift: number, lineWidth: number) => {
    context.beginPath()
    for (const [x, y] of points) {
      context.lineTo(x + shift, y)
    }
    context.strokeStyle = strokeColor
    context.lineWidth = lineWidth
    context.stroke()
  }
  strokeLimb(color, 0, thickness)
  strokeLimb('rgb(10 10 40 / 0.25)', thickness * 0.25, thickness * 0.5)
  strokeLimb('rgb(255 255 255 / 0.25)', -thickness * 0.25, thickness * 0.25)
}

function fillGroundShadow(context: Context, x: number, y: number, radius: number) {
  const shadow = context.createRadialGradient(0, 0, 0, 0, 0, radius)
  shadow.addColorStop(0, 'rgb(15 15 35 / 0.55)')
  shadow.addColorStop(1, 'rgb(15 15 35 / 0)')
  context.save()
  context.translate(x, y)
  context.scale(1, 0.35)
  context.fillStyle = shadow
  context.fillRect(-radius, -radius, radius * 2, radius * 2)
  context.restore()
}

// ---------- the scenery ----------

/** A tower seen from above: its roof, its lit front and its windows. */
function drawTower(context: Context, x: number, top: number, width: number, shade: string) {
  const roofHeight = width * 0.35
  const lean = x < CANVAS_WIDTH / 2 ? -width * 0.25 : width * 0.25
  const front = context.createLinearGradient(0, top, 0, top + 620)
  front.addColorStop(0, shade)
  front.addColorStop(1, 'rgb(150 180 225 / 0)')
  fillShape(context, front, [[x, top], [x + width, top], [x + width, top + 620], [x, top + 620]])
  fillShape(context, '#b9cdf0', [[x, top], [x + width, top], [x + width + lean, top - roofHeight], [x + lean, top - roofHeight]])
  context.fillStyle = 'rgb(225 238 255 / 0.28)'
  const windowSpacing = width / 5
  for (let row = 0; row < 11; row++) {
    for (let column = 0; column < 4; column++) {
      const isDark = (row * 7 + column * 5 + Math.round(x)) % 4 === 0
      if (!isDark) {
        context.fillRect(x + windowSpacing * (column + 0.7), top + 26 + row * 34, windowSpacing * 0.5, 17)
      }
    }
  }
}

function drawCity(context: Context) {
  const shades = ['#6f8fc9', '#5f80bd', '#7c9bd2']
  // From far to near, so near towers cover far ones.
  for (let row = 0; row < 7; row++) {
    const width = 85 + row * 22
    for (let column = 0; column < 9; column++) {
      const sidewaysShift = Math.sin(row * 5.1 + column * 2.3) * 40
      const heightShift = Math.sin(row * 3.7 + column * 7.9) * 90
      const x = column * width * 1.5 - 60 + sidewaysShift
      const top = -60 + row * 270 + heightShift
      drawTower(context, x, top, width, shades[(row + column) % shades.length])
    }
    // Mist between the rows makes far towers paler.
    context.fillStyle = 'rgb(160 190 235 / 0.2)'
    context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
  }
}

function drawBridge(context: Context) {
  const farEnd = projectToScreen(0, 700)
  const nearEnd = projectToScreen(0, -14)
  const middle = CANVAS_WIDTH / 2
  const drawStrip = (color: string | CanvasGradient, widthFactor: number) => {
    const farHalfWidth = BRIDGE_HALF_WIDTH * farEnd.scale * widthFactor
    const nearHalfWidth = BRIDGE_HALF_WIDTH * nearEnd.scale * widthFactor
    fillShape(context, color, [
      [middle - farHalfWidth, farEnd.y],
      [middle + farHalfWidth, farEnd.y],
      [middle + nearHalfWidth, nearEnd.y],
      [middle - nearHalfWidth, nearEnd.y],
    ])
  }
  context.save()
  context.shadowColor = 'rgb(20 30 70 / 0.7)'
  context.shadowBlur = 60
  drawStrip('#3d3a3f', 1.12)
  context.restore()
  const asphalt = context.createLinearGradient(0, 0, 0, CANVAS_HEIGHT)
  asphalt.addColorStop(0, '#a9a4a6')
  asphalt.addColorStop(0.45, '#8d8788')
  asphalt.addColorStop(1, '#6d686c')
  drawStrip(asphalt, 1.02)
  // Tyres wore two paler tracks into each lane.
  context.globalAlpha = 0.1
  drawStrip('#ffffff', 0.72)
  drawStrip('#000000', 0.3)
  context.globalAlpha = 1
}

function drawBackground(context: Context) {
  const air = context.createLinearGradient(0, 0, 0, CANVAS_HEIGHT)
  air.addColorStop(0, '#b4cdf2')
  air.addColorStop(1, '#5f7fbe')
  context.fillStyle = air
  context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
  drawCity(context)
  drawBridge(context)
  drawVignette(context)
}

/** Mist over the far end of the bridge, where enemies come from. */
function drawMist(context: Context) {
  const mist = context.createLinearGradient(0, 0, 0, 620)
  mist.addColorStop(0, 'rgb(190 212 246 / 1)')
  mist.addColorStop(0.45, 'rgb(190 212 246 / 0.75)')
  mist.addColorStop(1, 'rgb(190 212 246 / 0)')
  context.fillStyle = mist
  context.fillRect(0, 0, CANVAS_WIDTH, 620)
}

/** Darker corners draw the eye to the middle. */
function drawVignette(context: Context) {
  const middleX = CANVAS_WIDTH / 2
  const middleY = CANVAS_HEIGHT * 0.5
  const vignette = context.createRadialGradient(middleX, middleY, 650, middleX, middleY, 1250)
  vignette.addColorStop(0, 'rgb(15 15 50 / 0)')
  vignette.addColorStop(1, 'rgb(15 15 50 / 0.55)')
  context.fillStyle = vignette
  context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
}

// ---------- figures ----------

/** A soldier from behind, 130 wide and 185 high. */
function drawSoldier(context: Context, step: WalkStep) {
  const leftFootY = step === 0 ? 168 : 150
  const rightFootY = step === 0 ? 150 : 168
  drawLimb(context, SOLDIER_BLUE, [[52, 118], [48, leftFootY - 14]], 23)
  drawLimb(context, SOLDIER_BLUE, [[76, 118], [80, rightFootY - 14]], 23)
  fillBox(context, DARK, 35, leftFootY - 14, 25, 22, 8)
  fillBox(context, DARK, 68, rightFootY - 14, 25, 22, 8)
  // The rifle points up the bridge, held on the right.
  fillBox(context, '#30333f', 97, 14, 9, 52, 3)
  fillBox(context, '#4a4e5e', 93, 48, 17, 42, 4)
  drawLimb(context, SOLDIER_BLUE, [[38, 68], [24, 90], [38, 104]], 20)
  drawLimb(context, SOLDIER_BLUE, [[90, 68], [106, 88], [101, 76]], 20)
  fillBall(context, '#33363f', 101, 74, 10)
  fillBox(context, SOLDIER_BLUE, 33, 54, 62, 72, 20)
  fillBox(context, DARK, 34, 112, 60, 12, 5)
  fillBox(context, '#5b4738', 38, 58, 52, 54, 13)
  fillBox(context, '#7a6049', 43, 82, 42, 26, 8)
  fillBox(context, '#8f7359', 36, 48, 56, 15, 7)
  fillBox(context, '#e0b060', 59, 80, 10, 9, 2)
  fillBall(context, '#e0a87e', 64, 44, 13)
  fillBall(context, '#6f9cf2', 64, 30, 24)
  fillBox(context, '#234a9e', 40, 34, 48, 9, 4)
}

/** A zombie from the front, 130 wide and 185 high. */
function drawZombie(context: Context, look: (typeof ZOMBIE_LOOKS)[number], step: WalkStep) {
  const leftFootY = step === 0 ? 172 : 156
  const rightFootY = step === 0 ? 156 : 172
  drawLimb(context, look.trousers, [[54, 118], [50, leftFootY - 12]], 21)
  drawLimb(context, look.trousers, [[77, 118], [82, rightFootY - 12]], 21)
  fillBox(context, '#2c2728', 36, leftFootY - 13, 26, 17, 7)
  fillBox(context, '#2c2728', 70, rightFootY - 13, 26, 17, 7)
  fillShape(context, look.shirt, [[38, 62], [92, 62], [96, 122], [84, 114], [74, 128], [62, 116], [50, 127], [36, 118]])
  fillBox(context, look.shirt, 37, 58, 56, 56, 15)
  // Torn cloth and a wound.
  fillShape(context, look.skin, [[66, 78], [84, 74], [80, 98], [68, 104]])
  fillShape(context, '#a32e2e', [[69, 84], [80, 80], [77, 94], [71, 97]])
  // Both arms reach for the squad.
  const leftHandY = step === 0 ? 116 : 104
  const rightHandY = step === 0 ? 104 : 116
  drawLimb(context, look.skin, [[38, 70], [22, 88], [28, leftHandY]], 17)
  drawLimb(context, look.skin, [[92, 70], [108, 88], [102, rightHandY]], 17)
  fillBall(context, look.skin, 28, leftHandY + 4, 11)
  fillBall(context, look.skin, 102, rightHandY + 4, 11)
  fillBall(context, look.skin, 65, 38, 28)
  fillShape(context, '#3a3630', [[38, 32], [42, 12], [60, 4], [84, 8], [93, 30], [82, 21], [74, 26], [64, 18], [52, 26]])
  fillBall(context, '#22262a', 54, 38, 9)
  fillBall(context, '#22262a', 77, 38, 9)
  fillBall(context, '#ffe45c', 54, 39, 5)
  fillBall(context, '#ffe45c', 77, 39, 5)
  fillBox(context, '#3b1518', 53, 51, 25, 11, 5)
  fillShape(context, '#f4efd8', [[56, 51], [62, 51], [59, 57]])
  fillShape(context, '#f4efd8', [[68, 51], [74, 51], [71, 57]])
}

function drawMonsterFace(context: Context, x: number, y: number, size: number) {
  fillBall(context, WHITE, x, y, 68 * size)
  fillBall(context, EYE_RED, x, y + 8 * size, 42 * size)
  fillBall(context, DARK, x, y + 12 * size, 20 * size)
  fillBall(context, WHITE, x - 18 * size, y - 12 * size, 10 * size)
  // An angry eyelid.
  fillShape(context, MONSTER_DARK_PURPLE, [
    [x - 78 * size, y - 74 * size],
    [x + 78 * size, y - 74 * size],
    [x + 72 * size, y - 40 * size],
    [x, y - 18 * size],
    [x - 72 * size, y - 40 * size],
  ])
}

/** The one-eyed monster, 480 wide and 600 high. */
function drawBoss(context: Context) {
  fillShape(context, HORN, [[120, 150], [44, 90], [50, 14], [92, 66], [185, 92]])
  fillShape(context, HORN, [[360, 150], [436, 90], [430, 14], [388, 66], [295, 92]])
  drawLimb(context, MONSTER_DARK_PURPLE, [[165, 450], [155, 540]], 92)
  drawLimb(context, MONSTER_DARK_PURPLE, [[315, 450], [325, 540]], 92)
  drawLimb(context, MONSTER_DARK_PURPLE, [[110, 280], [52, 370], [66, 450]], 72)
  drawLimb(context, MONSTER_DARK_PURPLE, [[370, 280], [428, 370], [414, 450]], 72)
  for (const clawX of [40, 66, 92, 388, 414, 440]) {
    fillShape(context, HORN, [[clawX - 12, 468], [clawX + 12, 468], [clawX, 510]])
  }
  for (const clawX of [122, 155, 188, 292, 325, 358]) {
    fillShape(context, HORN, [[clawX - 14, 570], [clawX + 14, 570], [clawX, 596]])
  }
  fillBox(context, MONSTER_PURPLE, 88, 74, 304, 440, 140)
  fillBox(context, '#c4a5ee', 160, 345, 160, 150, 70)
  for (let y = 380; y < 480; y += 30) {
    fillBox(context, '#ab88dc', 178, y, 124, 7, 3)
  }
  for (const [spotX, spotY, radius] of [[122, 300, 16], [140, 340, 10], [356, 290, 18], [338, 336, 11], [350, 390, 9]]) {
    fillBall(context, MONSTER_DARK_PURPLE, spotX, spotY, radius)
  }
  drawMonsterFace(context, 240, 190, 1)
  fillBox(context, '#2a1030', 148, 276, 184, 54, 24)
  for (let x = 160; x < 315; x += 27) {
    fillShape(context, WHITE, [[x, 276], [x + 24, 276], [x + 12, 304]])
    fillShape(context, WHITE, [[x + 4, 330], [x + 24, 330], [x + 14, 310]])
  }
}

// ---------- the pillar ----------

const PILLAR_MIDDLE = 190
const PILLAR_RADIUS = 172
const PILLAR_TOP = 150
const PILLAR_BOTTOM = 600
const DISC_HEIGHT = 10

/** The wavy edge of a paper disc, squashed as seen from above. */
function traceDisc(context: Context, y: number) {
  context.beginPath()
  for (let degrees = 0; degrees <= 360; degrees += 4) {
    const angle = (degrees * Math.PI) / 180
    const radius = PILLAR_RADIUS + Math.cos(angle * 18) * 5
    const x = PILLAR_MIDDLE + Math.cos(angle) * radius
    context.lineTo(x, y + Math.sin(angle) * radius * 0.26)
  }
  context.closePath()
}

/** The monster printed on the side of the pillar. */
function drawPrint(context: Context) {
  const ink = '#23232e'
  const paper = '#f6f7fb'
  fillShape(context, ink, [[118, 290], [84, 215], [160, 250]])
  fillShape(context, ink, [[262, 290], [296, 215], [220, 250]])
  context.fillStyle = ink
  context.beginPath()
  context.roundRect(104, 245, 172, 290, 70)
  context.roundRect(58, 350, 40, 130, 18)
  context.roundRect(282, 350, 40, 130, 18)
  context.roundRect(114, 500, 58, 110, 16)
  context.roundRect(208, 500, 58, 110, 16)
  context.fill()
  context.fillStyle = paper
  context.beginPath()
  context.arc(PILLAR_MIDDLE, 312, 34, 0, Math.PI * 2)
  context.fill()
  context.fillStyle = ink
  context.beginPath()
  context.arc(PILLAR_MIDDLE, 316, 16, 0, Math.PI * 2)
  context.fill()
}

/** A stack of paper discs with a monster printed on its side and the monster's head on top; 380 wide and 660 high. */
function drawPillar(context: Context) {
  const side = context.createLinearGradient(PILLAR_MIDDLE - PILLAR_RADIUS, 0, PILLAR_MIDDLE + PILLAR_RADIUS, 0)
  side.addColorStop(0, '#c3c8d6')
  side.addColorStop(0.3, '#ffffff')
  side.addColorStop(0.65, '#eceef5')
  side.addColorStop(1, '#8f94a8')
  for (let y = PILLAR_BOTTOM; y >= PILLAR_TOP; y -= DISC_HEIGHT) {
    traceDisc(context, y)
    context.fillStyle = side
    context.fill()
    context.strokeStyle = 'rgb(70 76 100 / 0.45)'
    context.lineWidth = 2
    context.stroke()
  }
  // Only the paper takes the ink.
  context.save()
  context.globalCompositeOperation = 'source-atop'
  context.globalAlpha = 0.88
  drawPrint(context)
  context.restore()
  // The gaps between the discs run through the print too.
  context.strokeStyle = 'rgb(255 255 255 / 0.22)'
  context.lineWidth = 2
  for (let y = PILLAR_TOP + DISC_HEIGHT; y <= PILLAR_BOTTOM; y += DISC_HEIGHT) {
    context.beginPath()
    context.ellipse(PILLAR_MIDDLE, y, PILLAR_RADIUS, PILLAR_RADIUS * 0.26, 0, 0.1, Math.PI - 0.1)
    context.stroke()
  }
  traceDisc(context, PILLAR_TOP)
  context.fillStyle = '#fbfcff'
  context.fill()
  fillGroundShadow(context, PILLAR_MIDDLE + 14, PILLAR_TOP + 8, 110)
  fillShape(context, HORN, [[140, 74], [108, 44], [112, 6], [134, 34], [168, 48]])
  fillShape(context, HORN, [[240, 74], [272, 44], [268, 6], [246, 34], [212, 48]])
  fillBox(context, MONSTER_PURPLE, 122, 40, 136, 122, 54)
  drawMonsterFace(context, PILLAR_MIDDLE, 92, 0.5)
}

// ---------- gates, shots and flashes ----------

function drawBullet(context: Context) {
  const glow = context.createLinearGradient(0, 0, 0, 130)
  glow.addColorStop(0, 'rgb(255 170 90 / 0.9)')
  glow.addColorStop(1, 'rgb(255 70 40 / 0)')
  fillShape(context, glow, [[15, 0], [23, 30], [15, 130], [7, 30]])
  const core = context.createLinearGradient(0, 0, 0, 95)
  core.addColorStop(0, WHITE)
  core.addColorStop(0.5, '#ffe6b0')
  core.addColorStop(1, 'rgb(255 190 110 / 0)')
  fillShape(context, core, [[15, 4], [18, 28], [15, 95], [12, 28]])
}

/** A glowing pane between two posts, 430 wide and 290 high. */
function drawGate(context: Context, color: string, glowColor: string) {
  const pane = context.createLinearGradient(0, 20, 0, 280)
  pane.addColorStop(0, `rgb(${color} / 0.9)`)
  pane.addColorStop(1, `rgb(${color} / 0.5)`)
  context.beginPath()
  context.roundRect(18, 20, 394, 255, 12)
  context.fillStyle = pane
  context.fill()
  fillShape(context, 'rgb(255 255 255 / 0.16)', [[70, 20], [170, 20], [90, 275], [18, 275], [18, 180]])
  context.save()
  context.shadowColor = glowColor
  context.shadowBlur = 18
  context.strokeStyle = glowColor
  context.lineWidth = 8
  context.stroke()
  context.beginPath()
  context.roundRect(22, 24, 386, 247, 10)
  context.stroke()
  context.restore()
  fillBox(context, '#4a4e60', 4, 6, 24, 282, 7)
  fillBox(context, '#4a4e60', 402, 6, 24, 282, 7)
  fillBox(context, glowColor, 4, 40, 24, 14, 3)
  fillBox(context, glowColor, 402, 40, 24, 14, 3)
}

function drawBurst(context: Context) {
  const middle = 100
  const glow = context.createRadialGradient(middle, middle, 0, middle, middle, middle)
  glow.addColorStop(0, 'rgb(255 255 240 / 1)')
  glow.addColorStop(0.25, 'rgb(255 215 110 / 0.95)')
  glow.addColorStop(0.55, 'rgb(255 110 40 / 0.55)')
  glow.addColorStop(1, 'rgb(220 40 20 / 0)')
  context.fillStyle = glow
  context.fillRect(0, 0, 200, 200)
  // Rays of uneven length.
  for (let i = 0; i < 11; i++) {
    const angle = (i / 11) * Math.PI * 2
    const length = 62 + ((i * 29) % 34)
    const tip: Point = [middle + Math.cos(angle) * length, middle + Math.sin(angle) * length]
    const leftSide: Point = [middle + Math.cos(angle - 0.18) * 24, middle + Math.sin(angle - 0.18) * 24]
    const rightSide: Point = [middle + Math.cos(angle + 0.18) * 24, middle + Math.sin(angle + 0.18) * 24]
    fillShape(context, 'rgb(255 235 170 / 0.8)', [leftSide, tip, rightSide])
  }
}

// ---------- all pictures ----------

function listPictures() {
  const pictures: Record<string, Picture> = {
    background: { width: CANVAS_WIDTH, height: CANVAS_HEIGHT, draw: drawBackground },
    mist: { width: CANVAS_WIDTH, height: 620, draw: drawMist },
    shadow: { width: 200, height: 80, draw: (context) => fillGroundShadow(context, 100, 40, 100) },
    boss: { width: 480, height: 610, draw: drawBoss, outlined: true },
    pillar: { width: 380, height: 660, draw: drawPillar, outlined: true },
    bullet: { width: 30, height: 130, draw: drawBullet },
    goodGate: { width: 430, height: 290, draw: (context) => drawGate(context, '30 140 235', '#9fe8ff') },
    badGate: { width: 430, height: 290, draw: (context) => drawGate(context, '215 35 50', '#ffc94d') },
    burst: { width: 200, height: 200, draw: drawBurst },
  }
  const steps: WalkStep[] = [0, 1]
  for (const step of steps) {
    pictures[`soldier-${step}`] = { width: 130, height: 185, draw: (context) => drawSoldier(context, step), outlined: true }
    for (const [lookNumber, look] of ZOMBIE_LOOKS.entries()) {
      const name = `zombie-${lookNumber}-${step}`
      pictures[name] = { width: 130, height: 185, draw: (context) => drawZombie(context, look, step), outlined: true }
    }
  }

  return pictures
}

/** Puts a dark copy of the figure behind it, moved a little to every side. */
function addOutline(context: Context, width: number, height: number) {
  const silhouette = document.createElement('canvas')
  silhouette.width = width
  silhouette.height = height
  const silhouetteContext = silhouette.getContext('2d')!
  silhouetteContext.drawImage(context.canvas, 0, 0)
  silhouetteContext.globalCompositeOperation = 'source-in'
  silhouetteContext.fillStyle = DARK
  silhouetteContext.fillRect(0, 0, width, height)
  context.globalCompositeOperation = 'destination-over'
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2
    context.drawImage(silhouette, Math.cos(angle) * OUTLINE_WIDTH, Math.sin(angle) * OUTLINE_WIDTH)
  }
}

export function createTextures(textures: Phaser.Textures.TextureManager) {
  const pictures = listPictures()
  for (const [name, picture] of Object.entries(pictures)) {
    const texture = textures.createCanvas(name, picture.width, picture.height)!
    picture.draw(texture.context)
    if (picture.outlined) {
      addOutline(texture.context, picture.width, picture.height)
    }
    texture.refresh()
  }
}
