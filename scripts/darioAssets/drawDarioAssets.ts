// Runs in the browser for scripts/exportDarioAssets.ts: draws the Phaser version's images with the shapes in
// darioDrawings.ts, and turns the levels into Tiled maps. Nothing here ships with the site.
import {
  BIG_PLAYER_HEIGHT, CASTLE_X, COLUMNS, createGame, ENEMY_HEIGHT, GROUND_Y, LEVELS, PLAYER_HEIGHT,
  ROWS, TILE, type Level, type Power,
} from '../../src/darioGame/darioGame.ts'
import {
  clouds, CREAM, drawBoss, drawBossBullet, drawBullet, drawCastle, drawCoin, drawEnemy, drawItem, drawPlayer,
  drawTileShape, ellipse, farHills, nearHills, ORANGE, polygon, rectangle, SCENERY, TEAL,
} from './darioDrawings.ts'
import { CLOUDS_WIDTH, VIEW_WIDTH, WORLD_HEIGHT } from '../../src/darioPhaser/darioLayout.ts'
import {
  BOSS_FRAME_HEIGHT, BOSS_FRAME_WIDTH, BOSS_PADDING_X, CASTLE_TOP, CLOUDS_HEIGHT, cloudsKey, ENEMY_FRAME_HEIGHT,
  ENEMY_FRAME_WIDTH, ENEMY_PADDING_TOP, FLAG_CLOTH_HEIGHT, FLAG_CLOTH_WIDTH, farHillsKey, HILLS_HEIGHT, ITEM_FRAME_SIZE, ITEM_FRAMES,
  levelMapKey, nearHillsKey, OBJECT_LAYER_NAME, POWERS, ROBOT_FEET_Y, ROBOT_FRAME_HEIGHT, ROBOT_FRAME_WIDTH, ROBOT_PADDING_X,
  ROBOT_POSES, skyKey, TILE_LAYER_NAME, TILESET, TILESET_NAME, type RobotPose,
} from '../../src/darioPhaser/darioAssets.ts'

type Context = CanvasRenderingContext2D

const images: Record<string, string> = {}
const maps: Record<string, unknown> = {}

/** Draws one PNG file; frames are laid out left to right, then top to bottom. */
function drawImage(fileName: string, width: number, height: number, draw: (context: Context) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width)
  canvas.height = Math.ceil(height)
  const context = canvas.getContext('2d')!
  draw(context)
  images[`${fileName}.png`] = canvas.toDataURL('image/png')
}

/** Draws each frame clipped to its own cell, with 0, 0 at the cell's top left. */
function drawFrames(context: Context, frameWidth: number, frameHeight: number, columns: number, draws: ((context: Context) => void)[]) {
  for (const [i, draw] of draws.entries()) {
    const left = (i % columns) * frameWidth
    const top = Math.floor(i / columns) * frameHeight
    context.save()
    context.beginPath()
    context.rect(left, top, frameWidth, frameHeight)
    context.clip()
    context.translate(left, top)
    draw(context)
    context.restore()
  }
}

function drawRobotPose(context: Context, power: Power, pose: RobotPose) {
  const game = createGame()
  const height = power === 'small' ? PLAYER_HEIGHT : BIG_PLAYER_HEIGHT
  game.power = power
  game.x = ROBOT_PADDING_X
  game.y = ROBOT_FEET_Y - height
  // Frames 10 and 13 have open eyes; while running, frame 13 lifts the left foot and frame 10 the right one.
  game.frame = pose === 'leftStep' ? 13 : 10
  game.moving = pose === 'leftStep' || pose === 'rightStep'
  game.onGround = pose !== 'jump'
  drawPlayer(context, game)
}

function drawCharacters() {
  const robotDraws = POWERS.flatMap((power) => ROBOT_POSES.map((pose) => (context: Context) => drawRobotPose(context, power, pose)))
  drawImage('robot', ROBOT_FRAME_WIDTH * ROBOT_POSES.length, ROBOT_FRAME_HEIGHT * POWERS.length, (context) => {
    drawFrames(context, ROBOT_FRAME_WIDTH, ROBOT_FRAME_HEIGHT, ROBOT_POSES.length, robotDraws)
  })

  const enemyTop = GROUND_Y - ENEMY_HEIGHT - ENEMY_PADDING_TOP
  const drawWalkingEnemy = (step: number) => (context: Context) => {
    context.translate(0, -enemyTop)
    // Frames 0 and 5 put the feet apart and together.
    drawEnemy(context, { x: 0, speed: -1, minX: 0, maxX: 0 }, step * 5)
  }
  const drawSquashedEnemy = (context: Context) => {
    ellipse(context, [0, ENEMY_FRAME_HEIGHT - 16, ENEMY_FRAME_WIDTH, ENEMY_FRAME_HEIGHT], 'rgb(123, 44, 191)')
  }
  drawImage('enemy', ENEMY_FRAME_WIDTH * 3, ENEMY_FRAME_HEIGHT, (context) => {
    drawFrames(context, ENEMY_FRAME_WIDTH, ENEMY_FRAME_HEIGHT, 3, [drawWalkingEnemy(0), drawWalkingEnemy(1), drawSquashedEnemy])
  })

  const drawBossStep = (step: number) => (context: Context) => {
    // The health bar above the boss is left out and drawn by the scene.
    context.translate(BOSS_PADDING_X, BOSS_FRAME_HEIGHT - 4)
    const boss = { x: 0, y: 0, speed: 0, verticalSpeed: 0, minX: 0, maxX: 0, health: 0, jumpFrame: 0, shootFrame: 0 }
    drawBoss(context, boss, step * 6)
  }
  drawImage('boss', BOSS_FRAME_WIDTH * 2, BOSS_FRAME_HEIGHT, (context) => {
    drawFrames(context, BOSS_FRAME_WIDTH, BOSS_FRAME_HEIGHT, 2, [drawBossStep(0), drawBossStep(1)])
  })
}

function drawPickups() {
  const middle = ITEM_FRAME_SIZE / 2
  // At this frame the coin faces the front: cos(frame / 6 + 32 / 100) is -1.
  const coinFacingFrame = (Math.PI - 0.32) * 6
  const draws: Record<keyof typeof ITEM_FRAMES, (context: Context) => void> = {
    mushroom: (context) => drawItem(context, { kind: 'mushroom', x: middle, y: 60, verticalSpeed: 0, landed: true }, 0),
    flower: (context) => drawItem(context, { kind: 'flower', x: middle, y: 60, verticalSpeed: 0, landed: true }, 0),
    coin: (context) => drawCoin(context, middle, middle, coinFacingFrame),
    bullet: (context) => drawBullet(context, { x: middle, y: middle, horizontalSpeed: 0, verticalSpeed: 0, bornFrame: 0 }),
    bossBullet: (context) => drawBossBullet(context, middle, middle, 0),
  }
  const ordered = Object.entries(ITEM_FRAMES).sort(([, first], [, second]) => first - second)
  const orderedDraws = ordered.map(([name]) => draws[name as keyof typeof ITEM_FRAMES])
  drawImage('items', ITEM_FRAME_SIZE * orderedDraws.length, ITEM_FRAME_SIZE, (context) => {
    drawFrames(context, ITEM_FRAME_SIZE, ITEM_FRAME_SIZE, orderedDraws.length, orderedDraws)
  })
}

function drawTiles() {
  const draws = TILESET.map((tile) => (context: Context) => drawTileShape(context, tile.kind, tile.isTop === true))
  drawImage('tiles', TILE * TILESET.length, TILE, (context) => drawFrames(context, TILE, TILE, TILESET.length, draws))
}

function drawScenery() {
  drawImage('castle', 4 * TILE + 2, GROUND_Y - CASTLE_TOP, (context) => {
    context.translate(-CASTLE_X + 1, -CASTLE_TOP)
    drawCastle(context)
  })
  drawImage('flag-cloth', FLAG_CLOTH_WIDTH, FLAG_CLOTH_HEIGHT, (context) => {
    polygon(context, [[FLAG_CLOTH_WIDTH, 0], [5, 30], [FLAG_CLOTH_WIDTH, FLAG_CLOTH_HEIGHT]], TEAL)
    ellipse(context, [53, 20, 75, 42], CREAM)
  })
  const poleHeight = GROUND_Y - 4 * TILE + 26
  drawImage('flag-pole', 28, poleHeight, (context) => {
    rectangle(context, [9, 26, 19, poleHeight], 0, 'rgb(230, 230, 240)')
    ellipse(context, [0, 0, 28, 28], ORANGE)
  })

  const hillsTop = WORLD_HEIGHT - HILLS_HEIGHT
  for (const level of [1, 2, 3] as const) {
    const scenery = SCENERY[level]
    drawImage(skyKey(level), VIEW_WIDTH, WORLD_HEIGHT, (context) => {
      const sky = context.createLinearGradient(0, 0, 0, WORLD_HEIGHT)
      sky.addColorStop(0, scenery.skyTop)
      sky.addColorStop(1, scenery.skyBottom)
      context.fillStyle = sky
      context.fillRect(0, 0, VIEW_WIDTH, WORLD_HEIGHT)
      // Levels 1 and 3 have a low sun, level 2 a moon high up.
      const glowTop = level === 2 ? 330 : 520
      ellipse(context, [500, glowTop, 700, glowTop + 200], scenery.outerGlow)
      ellipse(context, [525, glowTop + 25, 675, glowTop + 175], scenery.innerGlow)
    })
    drawImage(cloudsKey(level), CLOUDS_WIDTH, CLOUDS_HEIGHT, (context) => {
      context.fillStyle = scenery.clouds
      context.fill(clouds)
    })
    drawImage(farHillsKey(level), 3000, HILLS_HEIGHT, (context) => {
      context.translate(0, -hillsTop)
      context.fillStyle = scenery.farHills
      context.fill(farHills)
    })
    drawImage(nearHillsKey(level), 3600, HILLS_HEIGHT, (context) => {
      context.translate(0, -hillsTop)
      context.fillStyle = scenery.nearHills
      context.fill(nearHills)
    })
  }
}

// ---------- Tiled maps ----------

type TiledProperty = { name: string; type: 'string' | 'float' | 'bool'; value: string | number | boolean }

const numberProperty = (name: string, value: number): TiledProperty => ({ name, type: 'float', value })

function createTiledTileset() {
  const tiles = TILESET.map((tile, id) => {
    const properties: TiledProperty[] = [
      { name: 'kind', type: 'string', value: tile.kind },
      { name: 'collides', type: 'bool', value: true },
    ]
    if (tile.content) {
      properties.push({ name: 'content', type: 'string', value: tile.content })
    }
    return { id, properties }
  })
  return {
    firstgid: 1,
    name: TILESET_NAME,
    image: 'tiles.png',
    imagewidth: TILE * TILESET.length,
    imageheight: TILE,
    tilewidth: TILE,
    tileheight: TILE,
    tilecount: TILESET.length,
    columns: TILESET.length,
    margin: 0,
    spacing: 0,
    tiles,
  }
}

/** A Tiled map of one level: a tile layer and an object layer with coins, enemies and the boss. */
function createLevelMap(level: Level) {
  const layout = LEVELS[level]
  const levelTiles = createGame(level).tiles
  const data: number[] = new Array(COLUMNS * ROWS).fill(0)
  for (const tile of levelTiles.values()) {
    const isTop = !levelTiles.has(`${tile.column},${tile.row - 1}`)
    const id = TILESET.findIndex((entry) => {
      const sameKind = entry.kind === tile.kind
      const sameTop = tile.kind !== 'ground' || (entry.isTop === true) === isTop
      const sameContent = entry.content === tile.content
      return sameKind && sameTop && sameContent
    })
    data[tile.row * COLUMNS + tile.column] = id + 1
  }

  let nextObjectId = 1
  const createObject = (type: string, x: number, y: number, properties: TiledProperty[] = []) => {
    const id = nextObjectId
    nextObjectId += 1
    return { id, name: '', type, x, y, width: 0, height: 0, rotation: 0, visible: true, point: true, properties }
  }
  const coins = layout.coinCells.map(([column, row]) => createObject('coin', (column + 0.5) * TILE, (row + 0.5) * TILE))
  const enemies = layout.enemies.map((enemy) => {
    const properties = [numberProperty('speed', enemy.speed), numberProperty('minX', enemy.minX), numberProperty('maxX', enemy.maxX)]
    return createObject('enemy', enemy.x, GROUND_Y, properties)
  })
  const bosses = layout.boss ? [createObject('boss', layout.boss.x, GROUND_Y, [numberProperty('minX', layout.boss.minX), numberProperty('maxX', layout.boss.maxX)])] : []

  maps[`${levelMapKey(level)}.json`] = {
    type: 'map',
    version: '1.10',
    tiledversion: '1.10.2',
    orientation: 'orthogonal',
    renderorder: 'right-down',
    infinite: false,
    width: COLUMNS,
    height: ROWS,
    tilewidth: TILE,
    tileheight: TILE,
    nextlayerid: 3,
    nextobjectid: nextObjectId,
    layers: [
      { id: 1, name: TILE_LAYER_NAME, type: 'tilelayer', width: COLUMNS, height: ROWS, x: 0, y: 0, opacity: 1, visible: true, data },
      { id: 2, name: OBJECT_LAYER_NAME, type: 'objectgroup', draworder: 'topdown', x: 0, y: 0, opacity: 1, visible: true, objects: [...coins, ...enemies, ...bosses] },
    ],
    tilesets: [createTiledTileset()],
  }
}

drawCharacters()
drawPickups()
drawTiles()
drawScenery()
for (const level of [1, 2, 3] as const) {
  createLevelMap(level)
}
Object.assign(window, { darioAssets: { images, maps } })
