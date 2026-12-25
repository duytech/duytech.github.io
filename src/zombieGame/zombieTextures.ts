// Draws every picture of the game in code. Standing figures touch the ground near the bottom of their picture.
import type Phaser from 'phaser'
import type { BossName } from './zombieBosses.ts'
import type { LevelNumber } from './zombieLevels.ts'
import { WEAPON_NAMES, type WeaponName } from './zombieWeapons.ts'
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
const RUNNER_LOOK = { skin: '#d9775a', shirt: '#4a3440', trousers: '#2f2c3a' }
const BRUTE_LOOK = { skin: '#8d7bb5', shirt: '#4d5568', trousers: '#33303f' }

/** The colors of a level: rgb parts, so that mist and towers can fade. */
interface Scenery {
  airTop: string
  airBottom: string
  mist: string
  towers: string[]
  roof: string
  windows: string
}

const SCENERIES: Record<LevelNumber, Scenery> = {
  1: { airTop: '180 205 242', airBottom: '95 127 190', mist: '190 212 246', towers: ['#6f8fc9', '#5f80bd', '#7c9bd2'], roof: '#b9cdf0', windows: '225 238 255' },
  2: { airTop: '255 205 160', airBottom: '165 85 110', mist: '255 214 176', towers: ['#c9786f', '#b0626f', '#d68c78'], roof: '#f5b99a', windows: '255 240 190' },
  3: { airTop: '185 225 165', airBottom: '60 115 95', mist: '198 232 176', towers: ['#5f9a7c', '#4c8570', '#75ab82'], roof: '#a8d3a4', windows: '225 255 190' },
  4: { airTop: '70 85 150', airBottom: '22 26 66', mist: '92 110 178', towers: ['#38457f', '#2c386e', '#455292'], roof: '#5f6fae', windows: '255 226 140' },
  5: { airTop: '215 85 60', airBottom: '60 14 34', mist: '222 104 72', towers: ['#7a2a34', '#651f30', '#8f3838'], roof: '#c45a48', windows: '255 200 90' },
}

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
function drawTower(context: Context, scenery: Scenery, x: number, top: number, width: number, shade: string) {
  const roofHeight = width * 0.35
  const lean = x < CANVAS_WIDTH / 2 ? -width * 0.25 : width * 0.25
  const front = context.createLinearGradient(0, top, 0, top + 620)
  front.addColorStop(0, shade)
  front.addColorStop(1, `rgb(${scenery.airBottom} / 0)`)
  fillShape(context, front, [[x, top], [x + width, top], [x + width, top + 620], [x, top + 620]])
  fillShape(context, scenery.roof, [[x, top], [x + width, top], [x + width + lean, top - roofHeight], [x + lean, top - roofHeight]])
  context.fillStyle = `rgb(${scenery.windows} / 0.3)`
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

function drawCity(context: Context, scenery: Scenery) {
  // From far to near, so near towers cover far ones.
  for (let row = 0; row < 7; row++) {
    const width = 85 + row * 22
    for (let column = 0; column < 9; column++) {
      const sidewaysShift = Math.sin(row * 5.1 + column * 2.3) * 40
      const heightShift = Math.sin(row * 3.7 + column * 7.9) * 90
      const x = column * width * 1.5 - 60 + sidewaysShift
      const top = -60 + row * 270 + heightShift
      const shade = scenery.towers[(row + column) % scenery.towers.length]
      drawTower(context, scenery, x, top, width, shade)
    }
    // Mist between the rows makes far towers paler.
    context.fillStyle = `rgb(${scenery.airTop} / 0.18)`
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

function drawBackground(context: Context, scenery: Scenery) {
  const air = context.createLinearGradient(0, 0, 0, CANVAS_HEIGHT)
  air.addColorStop(0, `rgb(${scenery.airTop})`)
  air.addColorStop(1, `rgb(${scenery.airBottom})`)
  context.fillStyle = air
  context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
  drawCity(context, scenery)
  drawBridge(context)
  drawVignette(context)
}

/** Mist over the far end of the bridge, where enemies come from. */
function drawMist(context: Context, scenery: Scenery) {
  const mist = context.createLinearGradient(0, 0, 0, 620)
  mist.addColorStop(0, `rgb(${scenery.mist} / 1)`)
  mist.addColorStop(0.45, `rgb(${scenery.mist} / 0.75)`)
  mist.addColorStop(1, `rgb(${scenery.mist} / 0)`)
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

/** The gun a soldier holds up, pointing up the bridge. */
function drawHeldGun(context: Context, weaponName: WeaponName) {
  switch (weaponName) {
    case 'rifle':
      fillBox(context, '#30333f', 97, 14, 9, 52, 3)
      fillBox(context, '#4a4e5e', 93, 48, 17, 42, 4)
      break
    case 'shotgun':
      fillBox(context, '#4a4e5e', 92, 12, 9, 56, 3)
      fillBox(context, '#4a4e5e', 102, 12, 9, 56, 3)
      fillBox(context, '#a5653a', 91, 50, 21, 42, 5)
      break
    case 'machineGun':
      fillBox(context, '#30333f', 93, 8, 6, 60, 2)
      fillBox(context, '#30333f', 100, 8, 6, 60, 2)
      fillBox(context, '#30333f', 107, 8, 6, 60, 2)
      fillBox(context, '#d9a53a', 90, 50, 26, 40, 5)
      break
    case 'rocket':
      fillBox(context, '#5d7a48', 91, 14, 26, 82, 8)
      fillShape(context, '#d8412f', [[92, 16], [104, 0], [116, 16]])
      break
    case 'laser':
      fillBox(context, '#e8edf6', 93, 22, 20, 70, 7)
      fillBox(context, '#35e0ff', 99, 6, 8, 62, 4)
      break
  }
}

/** A soldier from behind, 130 wide and 185 high. */
function drawSoldier(context: Context, step: WalkStep, weaponName: WeaponName) {
  const leftFootY = step === 0 ? 168 : 150
  const rightFootY = step === 0 ? 150 : 168
  drawLimb(context, SOLDIER_BLUE, [[52, 118], [48, leftFootY - 14]], 23)
  drawLimb(context, SOLDIER_BLUE, [[76, 118], [80, rightFootY - 14]], 23)
  fillBox(context, DARK, 35, leftFootY - 14, 25, 22, 8)
  fillBox(context, DARK, 68, rightFootY - 14, 25, 22, 8)
  drawHeldGun(context, weaponName)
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

/** A huge zombie with shoulder plates, 230 wide and 320 high. */
function drawBrute(context: Context, step: WalkStep) {
  context.save()
  context.scale(1.7, 1.7)
  drawZombie(context, BRUTE_LOOK, step)
  context.restore()
  for (const x of [58, 164]) {
    fillShape(context, HORN, [[x - 16, 92], [x, 48], [x + 16, 92]])
    fillBall(context, '#5b6275', x, 108, 32)
    fillBall(context, '#8a92a8', x, 106, 9)
  }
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

/** The one-eyed monster. Every boss is 480 wide and 610 high. */
function drawCyclops(context: Context) {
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

/** The spider queen calls her brood. */
function drawSpider(context: Context) {
  const shell = '#3d4a3a'
  const legs: Point[][] = [
    [[190, 380], [90, 250], [20, 330]],
    [[180, 410], [70, 340], [14, 450]],
    [[185, 440], [84, 430], [40, 560]],
    [[205, 460], [130, 510], [120, 596]],
  ]
  for (const leg of legs) {
    const mirroredLeg = leg.map(([x, y]): Point => [480 - x, y])
    drawLimb(context, shell, leg, 24)
    drawLimb(context, shell, mirroredLeg, 24)
  }
  fillBall(context, '#55304e', 240, 190, 165)
  for (const [x, y, radius] of [[240, 95, 30], [175, 140, 24], [305, 140, 24], [240, 180, 34], [170, 220, 18], [310, 220, 18]]) {
    fillBall(context, '#e0564a', x, y, radius)
  }
  fillBall(context, shell, 240, 400, 108)
  for (const [x, y, radius] of [[200, 365, 25], [280, 365, 25], [240, 335, 15], [158, 385, 14], [322, 385, 14], [212, 325, 9], [268, 325, 9]]) {
    fillBall(context, '#ff4b3e', x, y, radius)
    fillBall(context, WHITE, x - radius * 0.3, y - radius * 0.3, radius * 0.25)
  }
  fillBox(context, '#240f18', 188, 420, 104, 34, 16)
  fillShape(context, HORN, [[194, 430], [226, 430], [216, 510]])
  fillShape(context, HORN, [[286, 430], [254, 430], [264, 510]])
}

/** The toad spits slime. */
function drawToad(context: Context) {
  const skin = '#6fa83c'
  const darkSkin = '#4d7f2c'
  drawLimb(context, darkSkin, [[110, 430], [40, 500], [70, 570]], 74)
  drawLimb(context, darkSkin, [[370, 430], [440, 500], [410, 570]], 74)
  for (const toeX of [34, 68, 102, 378, 412, 446]) {
    fillBall(context, darkSkin, toeX, 584, 20)
  }
  fillBox(context, skin, 40, 190, 400, 390, 170)
  fillBox(context, '#d9dc93', 110, 400, 260, 175, 86)
  for (const eyeX of [140, 340]) {
    fillBall(context, skin, eyeX, 190, 72)
    fillBall(context, '#ffdf4d', eyeX, 184, 50)
    fillBox(context, DARK, eyeX - 34, 174, 68, 20, 10)
  }
  for (const [x, y, radius] of [[80, 320, 18], [104, 360, 11], [396, 310, 20], [372, 352, 12], [240, 226, 16], [208, 250, 9], [274, 252, 10]]) {
    fillBall(context, '#c3e05a', x, y, radius)
  }
  fillBox(context, '#3a1c24', 90, 296, 300, 88, 42)
  fillBox(context, '#e0667a', 150, 338, 180, 44, 22)
  // Slime runs out of the mouth.
  for (const [x, length] of [[130, 60], [190, 96], [270, 70], [338, 104]]) {
    fillBox(context, '#b6f03c', x, 340, 20, length, 10)
  }
}

/** The golem hides behind a shield. */
function drawGolem(context: Context) {
  const stone = '#7d828f'
  const darkStone = '#5a5f6d'
  fillBox(context, darkStone, 120, 440, 100, 156, 18)
  fillBox(context, darkStone, 260, 440, 100, 156, 18)
  fillBox(context, darkStone, 8, 220, 96, 170, 26)
  fillBox(context, darkStone, 376, 220, 96, 170, 26)
  fillBox(context, stone, 2, 360, 112, 124, 30)
  fillBox(context, stone, 366, 360, 112, 124, 30)
  fillShape(context, stone, [[70, 190], [150, 140], [330, 140], [410, 190], [390, 400], [340, 480], [140, 480], [90, 400]])
  fillBox(context, stone, 82, 170, 316, 250, 50)
  fillBox(context, darkStone, 160, 40, 160, 150, 32)
  fillBox(context, stone, 146, 34, 188, 50, 18)
  fillBox(context, '#ffb52e', 184, 104, 40, 20, 8)
  fillBox(context, '#ffb52e', 256, 104, 40, 20, 8)
  fillBox(context, '#2b2d36', 192, 146, 96, 16, 6)
  // Lava glows in the cracks.
  context.save()
  context.shadowColor = '#ff7a1c'
  context.shadowBlur = 18
  const cracks: Point[][] = [
    [[240, 250], [200, 300], [226, 350], [190, 440]],
    [[240, 250], [290, 290], [270, 360], [310, 420]],
    [[120, 220], [150, 260], [130, 300]],
    [[360, 220], [336, 270], [362, 310]],
    [[40, 390], [66, 430], [50, 466]],
    [[440, 390], [416, 424], [436, 462]],
  ]
  for (const crack of cracks) {
    drawLimb(context, '#ff9a2e', crack, 9)
  }
  context.restore()
  fillBall(context, '#ffcf5a', 240, 250, 34)
}

/** The overlord does everything the others do. */
function drawOverlord(context: Context) {
  const skin = '#b3262e'
  const armor = '#2d2836'
  for (const side of [-1, 1]) {
    const wing: Point[] = [[60, 240], [150, 60], [236, 30], [205, 130], [232, 210], [190, 250], [205, 330], [130, 320], [70, 380]]
    fillShape(context, '#5a1424', wing.map(([x, y]): Point => [240 + side * x, y]))
    const wingBone: Point[] = [[70, 260], [150, 80], [226, 40]]
    drawLimb(context, '#7f1f30', wingBone.map(([x, y]): Point => [240 + side * x, y]), 14)
  }
  drawLimb(context, armor, [[190, 440], [180, 560]], 74)
  drawLimb(context, armor, [[290, 440], [300, 560]], 74)
  drawLimb(context, skin, [[140, 270], [92, 360], [120, 440]], 56)
  drawLimb(context, skin, [[340, 270], [388, 360], [360, 440]], 56)
  fillBox(context, armor, 130, 220, 220, 260, 64)
  fillShape(context, '#e0a93a', [[240, 270], [286, 330], [240, 410], [194, 330]])
  fillBall(context, '#ff5a3c', 240, 336, 24)
  for (const x of [130, 350]) {
    fillShape(context, HORN, [[x - 22, 224], [x, 160], [x + 22, 224]])
    fillBall(context, armor, x, 246, 46)
  }
  fillShape(context, HORN, [[176, 120], [110, 90], [92, 10], [140, 60], [204, 78]])
  fillShape(context, HORN, [[304, 120], [370, 90], [388, 10], [340, 60], [276, 78]])
  fillBox(context, skin, 160, 70, 160, 170, 62)
  fillShape(context, '#ffd94d', [[172, 78], [168, 22], [204, 52], [240, 10], [276, 52], [312, 22], [308, 78]])
  fillShape(context, '#fff27a', [[180, 126], [228, 146], [222, 162], [186, 152]])
  fillShape(context, '#fff27a', [[300, 126], [252, 146], [258, 162], [294, 152]])
  fillBox(context, '#2a0a10', 188, 184, 104, 34, 14)
  for (let x = 194; x < 284; x += 19) {
    fillShape(context, WHITE, [[x, 184], [x + 16, 184], [x + 8, 204]])
  }
}

/** The bubble around a boss that no bullet can hurt. */
function drawShield(context: Context) {
  const bubble = context.createRadialGradient(300, 330, 150, 300, 330, 300)
  bubble.addColorStop(0, 'rgb(110 225 255 / 0.08)')
  bubble.addColorStop(0.8, 'rgb(110 225 255 / 0.35)')
  bubble.addColorStop(0.95, 'rgb(225 250 255 / 0.95)')
  bubble.addColorStop(1, 'rgb(110 225 255 / 0)')
  context.fillStyle = bubble
  context.fillRect(0, 0, 600, 660)
}

/** Slime in flight, 130 wide and 120 high. */
function drawSlime(context: Context) {
  fillBall(context, '#8fd42a', 65, 62, 50)
  fillBall(context, '#8fd42a', 24, 88, 18)
  fillBall(context, '#8fd42a', 106, 84, 20)
  fillBall(context, '#d9ff7a', 46, 44, 13)
  fillBall(context, '#d9ff7a', 82, 72, 8)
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

// Every bullet picture is 30 wide and 130 high, its tip at the top.

function drawPellet(context: Context) {
  fillBall(context, '#ffb347', 15, 16, 11)
  fillBall(context, WHITE, 15, 14, 6)
}

function drawTracer(context: Context) {
  const streak = context.createLinearGradient(0, 0, 0, 130)
  streak.addColorStop(0, '#fff9c4')
  streak.addColorStop(1, 'rgb(255 214 60 / 0)')
  fillShape(context, streak, [[15, 0], [20, 14], [15, 130], [10, 14]])
}

function drawRocket(context: Context) {
  const flame = context.createLinearGradient(0, 56, 0, 130)
  flame.addColorStop(0, '#fff3b0')
  flame.addColorStop(0.4, '#ff9a2e')
  flame.addColorStop(1, 'rgb(255 60 30 / 0)')
  fillShape(context, flame, [[7, 56], [23, 56], [15, 130]])
  fillShape(context, '#8f2a22', [[1, 62], [8, 40], [22, 40], [29, 62]])
  fillBox(context, '#e4e8ef', 7, 16, 16, 44, 5)
  fillShape(context, '#d8412f', [[7, 20], [15, 0], [23, 20]])
}

function drawLaser(context: Context) {
  const beam = context.createLinearGradient(0, 0, 30, 0)
  beam.addColorStop(0, 'rgb(40 210 255 / 0)')
  beam.addColorStop(0.5, 'rgb(40 210 255 / 0.9)')
  beam.addColorStop(1, 'rgb(40 210 255 / 0)')
  context.fillStyle = beam
  context.fillRect(0, 0, 30, 130)
  fillBox(context, WHITE, 11, 0, 8, 130, 4)
}

const BULLET_DRAWINGS: Record<WeaponName, (context: Context) => void> = {
  rifle: drawBullet,
  shotgun: drawPellet,
  machineGun: drawTracer,
  rocket: drawRocket,
  laser: drawLaser,
}

// ---------- items ----------

/** A gun lying on its side, to recognize it by its shape. */
function drawGunIcon(context: Context, weaponName: WeaponName) {
  switch (weaponName) {
    case 'rifle':
      fillBox(context, '#4a4e5e', 40, 78, 84, 14, 4)
      fillBox(context, '#30333f', 34, 74, 46, 24, 5)
      fillBox(context, '#30333f', 58, 92, 14, 26, 4)
      break
    case 'shotgun':
      fillBox(context, '#4a4e5e', 52, 72, 78, 10, 4)
      fillBox(context, '#4a4e5e', 52, 83, 78, 10, 4)
      fillShape(context, '#a5653a', [[64, 72], [64, 96], [28, 114], [22, 96]])
      break
    case 'machineGun':
      for (const y of [66, 78, 90]) {
        fillBox(context, '#4a4e5e', 70, y, 60, 9, 3)
      }
      fillBox(context, '#d9a53a', 26, 62, 50, 42, 8)
      fillBox(context, '#30333f', 42, 100, 24, 26, 5)
      break
    case 'rocket':
      fillBox(context, '#5d7a48', 24, 68, 84, 28, 8)
      fillShape(context, '#d8412f', [[108, 66], [134, 82], [108, 98]])
      fillBox(context, '#30333f', 56, 94, 14, 24, 4)
      break
    case 'laser':
      fillBox(context, '#e8edf6', 26, 68, 66, 30, 10)
      fillBox(context, '#35e0ff', 74, 77, 58, 12, 6)
      fillBox(context, '#7a86a6', 42, 94, 16, 26, 5)
      break
  }
}

function drawFireRateIcon(context: Context) {
  fillShape(context, '#ffe14d', [[90, 38], [48, 90], [74, 90], [62, 134], [110, 76], [82, 76]])
}

function drawDamageIcon(context: Context) {
  for (const x of [44, 72, 100]) {
    fillBox(context, '#e0a93a', x, 82, 20, 44, 4)
    fillShape(context, '#ff7a4d', [[x, 84], [x + 2, 62], [x + 10, 44], [x + 18, 62], [x + 20, 84]])
  }
}

/** A glowing coin with an icon, 160 wide and 170 high. */
function drawItem(context: Context, color: string, drawIcon: (context: Context) => void) {
  const glow = context.createRadialGradient(80, 84, 50, 80, 84, 80)
  glow.addColorStop(0, `rgb(${color} / 0.9)`)
  glow.addColorStop(1, `rgb(${color} / 0)`)
  context.fillStyle = glow
  context.fillRect(0, 0, 160, 170)
  fillBall(context, `rgb(${color})`, 80, 84, 66)
  fillBall(context, '#f4f7ff', 80, 84, 56)
  drawIcon(context)
}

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

const BOSS_DRAWINGS: Record<BossName, (context: Context) => void> = {
  cyclops: drawCyclops,
  spider: drawSpider,
  toad: drawToad,
  golem: drawGolem,
  overlord: drawOverlord,
}

function listPictures() {
  const pictures: Record<string, Picture> = {
    shadow: { width: 200, height: 80, draw: (context) => fillGroundShadow(context, 100, 40, 100) },
    shield: { width: 600, height: 660, draw: drawShield },
    slime: { width: 130, height: 120, draw: drawSlime, outlined: true },
    pillar: { width: 380, height: 660, draw: drawPillar, outlined: true },
    'item-fireRate': { width: 160, height: 170, draw: (context) => drawItem(context, '255 170 40', drawFireRateIcon) },
    'item-damage': { width: 160, height: 170, draw: (context) => drawItem(context, '235 70 60', drawDamageIcon) },
    goodGate: { width: 430, height: 290, draw: (context) => drawGate(context, '30 140 235', '#9fe8ff') },
    badGate: { width: 430, height: 290, draw: (context) => drawGate(context, '215 35 50', '#ffc94d') },
    burst: { width: 200, height: 200, draw: drawBurst },
  }
  for (const [bossName, draw] of Object.entries(BOSS_DRAWINGS)) {
    pictures[`boss-${bossName}`] = { width: 480, height: 610, draw, outlined: true }
  }
  const steps: WalkStep[] = [0, 1]
  for (const weaponName of WEAPON_NAMES) {
    const drawIcon = (context: Context) => drawGunIcon(context, weaponName)
    pictures[`bullet-${weaponName}`] = { width: 30, height: 130, draw: BULLET_DRAWINGS[weaponName] }
    pictures[`item-${weaponName}`] = { width: 160, height: 170, draw: (context) => drawItem(context, '60 175 255', drawIcon) }
    for (const step of steps) {
      const name = `soldier-${weaponName}-${step}`
      pictures[name] = { width: 130, height: 185, draw: (context) => drawSoldier(context, step, weaponName), outlined: true }
    }
  }
  for (const step of steps) {
    pictures[`runner-${step}`] = { width: 130, height: 185, draw: (context) => drawZombie(context, RUNNER_LOOK, step), outlined: true }
    pictures[`brute-${step}`] = { width: 230, height: 320, draw: (context) => drawBrute(context, step), outlined: true }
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

function createTexture(textures: Phaser.Textures.TextureManager, name: string, picture: Picture) {
  const texture = textures.createCanvas(name, picture.width, picture.height)!
  picture.draw(texture.context)
  if (picture.outlined) {
    addOutline(texture.context, picture.width, picture.height)
  }
  texture.refresh()
}

export function createTextures(textures: Phaser.Textures.TextureManager) {
  const pictures = listPictures()
  for (const [name, picture] of Object.entries(pictures)) {
    createTexture(textures, name, picture)
  }
}

/** Draws the large pictures of a level the first time it is shown; returns their names. */
export function createScenery(textures: Phaser.Textures.TextureManager, levelNumber: LevelNumber) {
  const names = { background: `background-${levelNumber}`, mist: `mist-${levelNumber}` }
  if (!textures.exists(names.background)) {
    const scenery = SCENERIES[levelNumber]
    const drawLevelBackground = (context: Context) => drawBackground(context, scenery)
    const drawLevelMist = (context: Context) => drawMist(context, scenery)
    createTexture(textures, names.background, { width: CANVAS_WIDTH, height: CANVAS_HEIGHT, draw: drawLevelBackground })
    createTexture(textures, names.mist, { width: CANVAS_WIDTH, height: 620, draw: drawLevelMist })
  }

  return names
}
