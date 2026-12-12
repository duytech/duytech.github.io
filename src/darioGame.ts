// Original platformer level and its rule-based bot. One step is 1/30 second.

export const TILE = 72
export const ROWS = 16
export const COLUMNS = 62
export const FRAMES_PER_SECOND = 30
export const PLAYER_WIDTH = 54
export const PLAYER_HEIGHT = 64
export const ENEMY_WIDTH = 60
export const ENEMY_HEIGHT = 52
export const GROUND_Y = 14 * TILE
export const FLAG_X = 55 * TILE + TILE / 2
export const CASTLE_X = 58 * TILE

const GRAVITY = 1.6
const JUMP_SPEED = -28
const STOMP_BOUNCE_SPEED = -18
const MAX_FALL_SPEED = 30
const RUN_SPEED = 8
const FINISH_SCREEN_FRAMES = 119
const LOST_SCREEN_FRAMES = 45

export type Level = 1 | 2
export type TileKind ='ground' | 'pillar' | 'goldBox' | 'usedBox' | 'brick' | 'stair'
export type SenseKind = 'gap' | 'wall' | 'enemy' | 'box'
export type Controls = 'bot' | { left: boolean; right: boolean; jump: boolean }

export interface Tile {
  column: number
  row: number
  kind: TileKind
  bumpFrame?: number
}

export interface Enemy {
  x: number
  speed: number
  minX: number
  maxX: number
  squashFrame?: number
}

export interface Coin {
  x: number
  y: number
  taken: boolean
}

export interface GameEvent {
  frame: number
  kind: 'jump' | 'coin' | 'box' | 'stomp' | 'flag' | 'enter' | 'lost'
  x: number
  y: number
}

export interface Sense {
  frame: number
  kind: SenseKind
  x: number
  y: number
}

export interface Game {
  level: Level
  /** Last completed step, -1 before the first one. */
  frame: number
  phase: 'run' | 'slide' | 'walk' | 'done' | 'lost'
  x: number
  y: number
  verticalSpeed: number
  onGround: boolean
  moving: boolean
  facingLeft: boolean
  landFrame: number
  /** Frame of the flag or of losing. */
  endFrame?: number
  score: number
  coinCount: number
  stompCount: number
  tiles: Map<string, Tile>
  coins: Coin[]
  enemies: Enemy[]
  events: GameEvent[]
  senses: Sense[]
}

const tileKey = (column: number, row: number) => `${column},${row}`

export function tileAt(game: Game, x: number, y: number): Tile | undefined {
  return game.tiles.get(tileKey(Math.floor(x / TILE), Math.floor(y / TILE)))
}

type PutTile = (column: number, row: number, kind: TileKind) => void

interface LevelLayout {
  /** Column ranges without ground, start included and end excluded. */
  gaps: [start: number, end: number][]
  placeTiles: (put: PutTile) => void
  coinCells: [column: number, row: number][]
  enemies: Enemy[]
}

function placeStairs(put: PutTile) {
  for (let column = 46; column < 51; column++) {
    const height = Math.min(column - 45, 4)
    for (let row = 14 - height; row < 14; row++) put(column, row, 'stair')
  }
}

function placePillar(put: PutTile, columns: number[], topRow: number) {
  for (const column of columns) for (let row = topRow; row < 14; row++) put(column, row, 'pillar')
}

export const LEVELS: Record<Level, LevelLayout> = {
  1: {
    gaps: [[15, 18], [36, 39]],
    placeTiles(put) {
      placePillar(put, [9, 10], 12)
      placePillar(put, [28, 29], 11)
      put(20, 10, 'goldBox')
      for (const column of [21, 22, 23]) put(column, 10, 'brick')
      placeStairs(put)
    },
    coinCells: [
      [4, 13], [5, 13], [6, 13],
      [15, 10], [16, 10], [17, 10],
      [9, 10], [10, 10],
      [36, 10], [37, 10], [38, 10],
      [31, 13], [32, 13], [33, 13],
      [51, 7], [52, 8],
    ],
    enemies: [
      { x: 25 * TILE, speed: -1.6, minX: 18 * TILE, maxX: 27 * TILE },
      { x: 34 * TILE, speed: -1.6, minX: 30 * TILE, maxX: 35 * TILE },
      { x: 43 * TILE, speed: -1.6, minX: 39 * TILE, maxX: 45 * TILE },
    ],
  },
  2: {
    gaps: [[12, 15], [34, 37], [42, 45]],
    placeTiles(put) {
      placePillar(put, [7], 11)
      put(18, 10, 'goldBox')
      for (const column of [19, 20]) put(column, 10, 'brick')
      put(21, 10, 'goldBox')
      placePillar(put, [26, 27], 11)
      placeStairs(put)
    },
    coinCells: [
      [4, 13], [5, 13],
      [7, 9],
      [12, 10], [13, 10], [14, 10],
      [26, 9], [27, 9],
      [34, 10], [35, 10], [36, 10],
      [42, 10], [43, 10], [44, 10],
      [51, 7], [52, 8],
    ],
    enemies: [
      { x: 22 * TILE, speed: -1.8, minX: 16 * TILE, maxX: 24 * TILE },
      { x: 30 * TILE, speed: 1.8, minX: 29 * TILE, maxX: 31 * TILE },
      { x: 40 * TILE, speed: -1.8, minX: 37 * TILE, maxX: 41 * TILE },
    ],
  },
}

function createTiles(layout: LevelLayout): Map<string, Tile> {
  const tiles = new Map<string, Tile>()
  const put: PutTile = (column, row, kind) => tiles.set(tileKey(column, row), { column, row, kind })

  for (let column = 0; column < COLUMNS; column++) {
    if (layout.gaps.some(([start, end]) => column >= start && column < end)) continue
    put(column, 14, 'ground')
    put(column, 15, 'ground')
  }
  layout.placeTiles(put)
  return tiles
}

export function createGame(level: Level = 1): Game {
  const layout = LEVELS[level]
  return {
    level,
    frame: -1,
    phase: 'run',
    x: 2 * TILE,
    y: GROUND_Y - PLAYER_HEIGHT,
    verticalSpeed: 0,
    onGround: true,
    moving: false,
    facingLeft: false,
    landFrame: -99,
    score: 0,
    coinCount: 0,
    stompCount: 0,
    tiles: createTiles(layout),
    coins: layout.coinCells.map(([column, row]) => ({ x: (column + 0.5) * TILE, y: (row + 0.5) * TILE, taken: false })),
    enemies: layout.enemies.map((enemy) => ({ ...enemy })),
    events: [],
    senses: [],
  }
}

/** True once the finish or lost screen has been shown long enough to start again. */
export function isRunOver(game: Game): boolean {
  if (game.endFrame === undefined) return false
  return game.frame - game.endFrame >= (game.phase === 'lost' ? LOST_SCREEN_FRAMES : FINISH_SCREEN_FRAMES)
}

/** What the bot wants to jump for; later checks win over earlier ones. */
function senseObstacle(game: Game): Omit<Sense, 'frame'> | undefined {
  const front = game.x + PLAYER_WIDTH
  const feet = game.y + PLAYER_HEIGHT
  let sense: Omit<Sense, 'frame'> | undefined

  if (!tileAt(game, front + 6, feet + 4)) sense = { kind: 'gap', x: front + 6, y: feet + 4 }
  for (let distance = 0; distance < 120; distance += 12) {
    if (tileAt(game, front + distance, feet - 10)) {
      sense = { kind: 'wall', x: front + distance, y: feet - 10 }
      break
    }
  }
  for (const enemy of game.enemies) {
    const distance = enemy.x - front
    if (enemy.squashFrame === undefined && distance >= 0 && distance <= 170 && Math.abs(GROUND_Y - feet) < 40) {
      sense = { kind: 'enemy', x: enemy.x + ENEMY_WIDTH / 2, y: GROUND_Y - ENEMY_HEIGHT / 2 }
    }
  }
  for (const tile of game.tiles.values()) {
    if (tile.kind !== 'goldBox') continue
    const boxX = (tile.column + 0.5) * TILE
    const distance = boxX - (game.x + PLAYER_WIDTH / 2)
    const height = feet - (tile.row + 1) * TILE
    if (distance >= 38 && distance <= 56 && height > 0 && height < 260) {
      sense = { kind: 'box', x: boxX, y: (tile.row + 0.5) * TILE }
    }
  }
  return sense
}

function addEvent(game: Game, kind: GameEvent['kind'], x = game.x, y = game.y) {
  game.events.push({ frame: game.frame, kind, x, y })
}

function loseGame(game: Game) {
  game.phase = 'lost'
  game.endFrame = game.frame
  game.moving = false
  addEvent(game, 'lost')
}

function moveHorizontally(game: Game, direction: number) {
  game.moving = direction !== 0
  if (direction === 0) return
  game.facingLeft = direction < 0
  game.x = Math.max(0, game.x + direction * RUN_SPEED)
  const side = direction > 0 ? game.x + PLAYER_WIDTH : game.x
  const blocked = [2, PLAYER_HEIGHT / 2, PLAYER_HEIGHT - 2].some((offset) => tileAt(game, side, game.y + offset))
  if (!blocked) return
  const column = Math.floor(side / TILE)
  game.x = direction > 0 ? column * TILE - PLAYER_WIDTH - 0.01 : (column + 1) * TILE + 0.01
}

function moveVertically(game: Game) {
  game.verticalSpeed = Math.min(game.verticalSpeed + GRAVITY, MAX_FALL_SPEED)
  game.y += game.verticalSpeed
  const wasOnGround = game.onGround
  game.onGround = false

  if (game.verticalSpeed > 0) {
    const feet = game.y + PLAYER_HEIGHT
    if (tileAt(game, game.x + 3, feet) || tileAt(game, game.x + PLAYER_WIDTH - 3, feet)) {
      game.y = Math.floor(feet / TILE) * TILE - PLAYER_HEIGHT
      game.verticalSpeed = 0
      game.onGround = true
      if (!wasOnGround) game.landFrame = game.frame
    }
  } else if (game.verticalSpeed < 0) {
    for (const offset of [6, PLAYER_WIDTH / 2, PLAYER_WIDTH - 6]) {
      const tile = tileAt(game, game.x + offset, game.y)
      if (!tile) continue
      game.y = (tile.row + 1) * TILE
      game.verticalSpeed = 0
      tile.bumpFrame = game.frame
      if (tile.kind === 'goldBox') {
        tile.kind = 'usedBox'
        game.score += 200
        game.coinCount += 1
        addEvent(game, 'box', (tile.column + 0.5) * TILE, tile.row * TILE)
      }
      break
    }
  }
}

function touchEnemies(game: Game) {
  const enemyTop = GROUND_Y - ENEMY_HEIGHT
  for (const enemy of game.enemies) {
    if (enemy.squashFrame !== undefined) continue
    const feet = game.y + PLAYER_HEIGHT
    const touching =
      game.x + PLAYER_WIDTH > enemy.x + 6 &&
      game.x < enemy.x + ENEMY_WIDTH - 6 &&
      feet > enemyTop + 4 &&
      game.y < GROUND_Y
    if (!touching) continue
    if (game.verticalSpeed <= 0 || feet - enemyTop >= 34) {
      loseGame(game)
      return
    }
    enemy.squashFrame = game.frame
    game.verticalSpeed = STOMP_BOUNCE_SPEED
    game.onGround = false
    game.score += 100
    game.stompCount += 1
    addEvent(game, 'stomp', enemy.x + ENEMY_WIDTH / 2, enemyTop)
  }
}

function collectCoins(game: Game) {
  for (const coin of game.coins) {
    if (coin.taken) continue
    if (Math.abs(coin.x - (game.x + PLAYER_WIDTH / 2)) >= 50) continue
    if (Math.abs(coin.y - (game.y + PLAYER_HEIGHT / 2)) >= 56) continue
    coin.taken = true
    game.score += 50
    game.coinCount += 1
    addEvent(game, 'coin', coin.x, coin.y)
  }
}

function stepRun(game: Game, controls: Controls) {
  let wantsJump: boolean
  let direction: number
  if (controls === 'bot') {
    const sense = game.onGround ? senseObstacle(game) : undefined
    if (sense) game.senses.push({ frame: game.frame, ...sense })
    wantsJump = sense !== undefined
    direction = 1
  } else {
    wantsJump = controls.jump
    direction = Number(controls.right) - Number(controls.left)
  }

  if (wantsJump && game.onGround) {
    game.verticalSpeed = JUMP_SPEED
    game.onGround = false
    addEvent(game, 'jump')
  }
  moveHorizontally(game, direction)
  moveVertically(game)
  touchEnemies(game)
  if (game.phase === 'lost') return
  collectCoins(game)

  if (game.y > ROWS * TILE) {
    loseGame(game)
  } else if (game.x + PLAYER_WIDTH >= FLAG_X - 4) {
    game.phase = 'slide'
    game.x = FLAG_X - PLAYER_WIDTH + 6
    game.verticalSpeed = 0
    game.facingLeft = false
    game.endFrame = game.frame
    game.score += Math.max(0, Math.floor((GROUND_Y - game.y) / TILE)) * 100 + 400
    addEvent(game, 'flag')
  }
}

export function stepGame(game: Game, controls: Controls) {
  game.frame += 1
  if (game.phase === 'run') {
    stepRun(game, controls)
  } else if (game.phase === 'slide') {
    game.y = Math.min(game.y + 9, GROUND_Y - PLAYER_HEIGHT)
    if (game.y >= GROUND_Y - PLAYER_HEIGHT) {
      game.phase = 'walk'
      game.moving = true
      game.onGround = true
      game.landFrame = game.frame
    }
  } else if (game.phase === 'walk') {
    game.x += 6
    if (game.x >= CASTLE_X + TILE) {
      game.phase = 'done'
      addEvent(game, 'enter')
    }
  }

  for (const enemy of game.enemies) {
    if (enemy.squashFrame !== undefined) continue
    enemy.x += enemy.speed
    if (enemy.x < enemy.minX || enemy.x > enemy.maxX) enemy.speed *= -1
  }
}
