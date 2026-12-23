// The levels and the sizes, speeds and timings of the game. Speeds and timings count in steps of 1/30 second.

export const TILE = 72
export const ROWS = 16
export const COLUMNS = 62
export const FRAMES_PER_SECOND = 30
export const PLAYER_WIDTH = 54
export const PLAYER_HEIGHT = 64
export const BIG_PLAYER_HEIGHT = 96
export const ENEMY_WIDTH = 60
export const ENEMY_HEIGHT = 52
export const GROUND_Y = 14 * TILE
export const FLAG_X = 55 * TILE + TILE / 2
export const CASTLE_X = 58 * TILE

export const GRAVITY = 1.6
export const JUMP_SPEED = -28
export const STOMP_BOUNCE_SPEED = -18
export const MAX_FALL_SPEED = 30
export const RUN_SPEED = 8
export const FINISH_SCREEN_FRAMES = 119
export const LOST_SCREEN_FRAMES = 45
export const HURT_FRAMES = 45
export const ITEM_SIZE = 56
// Faster than the robot, so a power-up lands ahead of it.
export const ITEM_SPEED = 10
export const ITEM_POP_SPEED = -12
export const BULLET_RADIUS = 12
export const BULLET_SPEED = 14
export const BULLET_BOUNCE_SPEED = -12
export const BULLET_LIFE_FRAMES = 60
export const SHOOT_WAIT_FRAMES = 8
export const MAX_BULLETS = 2
export const BOT_SHOOT_DISTANCE = 450
export const BOSS_WIDTH = 120
export const BOSS_HEIGHT = 120
export const BOSS_HEALTH = 10
export const BOSS_BULLET_RADIUS = 14
export const BOSS_SPEED = 1.5
export const BOSS_JUMP_SPEED = -20
export const BOSS_JUMP_WAIT_FRAMES = 90
export const BOSS_SHOOT_DISTANCE = 700
/** The boss fires low, so the robot can jump over its shots. */
export const BOSS_BULLET_Y = GROUND_Y - 40
/** While the boss lives, an energy barrier at this x keeps the robot from the flag. */
export const BARRIER_X = 54 * TILE
export const BOT_BOSS_DISTANCE = 320
export const BOT_DODGE_DISTANCE = 90

export type Level = 1 | 2 | 3
export type Power = 'small' | 'big' | 'flower'
export type ItemKind = 'mushroom' | 'flower'
export type TileKind = 'ground' | 'pillar' | 'goldBox' | 'usedBox' | 'brick' | 'stair'
export type SenseKind = 'gap' | 'wall' | 'enemy' | 'box'
export type GameEventKind =
  | 'jump' | 'coin' | 'box' | 'stomp' | 'flag' | 'enter' | 'lost' | 'grow' | 'flower' | 'shoot' | 'shot' | 'hurt'
  | 'bossShoot' | 'bossHit' | 'bossDown' | 'clash'

export interface Tile {
  column: number
  row: number
  kind: TileKind
  /** What a gold box gives instead of a coin. */
  content?: ItemKind
}

export interface Enemy {
  x: number
  speed: number
  minX: number
  maxX: number
}

const tileKey = (column: number, row: number) => `${column},${row}`

type PutTile = (column: number, row: number, kind: TileKind, content?: ItemKind) => void

interface LevelLayout {
  /** Column ranges without ground, start included and end excluded. */
  gaps: [start: number, end: number][]
  placeTiles: (put: PutTile) => void
  coinCells: [column: number, row: number][]
  enemies: Enemy[]
  boss?: { x: number; minX: number; maxX: number }
}

function placeStairs(put: PutTile) {
  for (let column = 46; column < 51; column++) {
    const height = Math.min(column - 45, 4)
    for (let row = 14 - height; row < 14; row++) {
      put(column, row, 'stair')
    }
  }
}

function placePillar(put: PutTile, columns: number[], topRow: number) {
  for (const column of columns) {
    for (let row = topRow; row < 14; row++) {
      put(column, row, 'pillar')
    }
  }
}

export const LEVELS: Record<Level, LevelLayout> = {
  1: {
    gaps: [[15, 18], [36, 39]],
    placeTiles(put) {
      placePillar(put, [9, 10], 12)
      placePillar(put, [28, 29], 11)
      put(20, 10, 'goldBox')
      for (const column of [21, 22, 23]) {
        put(column, 10, 'brick')
      }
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
      for (const column of [19, 20]) {
        put(column, 10, 'brick')
      }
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
  3: {
    gaps: [[13, 16], [36, 39]],
    placeTiles(put) {
      put(6, 10, 'goldBox', 'mushroom')
      put(21, 10, 'goldBox', 'flower')
      placePillar(put, [27, 28], 11)
    },
    coinCells: [
      [3, 13], [4, 13],
      [13, 10], [14, 10], [15, 10],
      [17, 13], [18, 13], [19, 13],
      [27, 9], [28, 9],
      [36, 10], [37, 10], [38, 10],
      [41, 13], [42, 13],
    ],
    enemies: [
      { x: 19 * TILE, speed: -1.8, minX: 16 * TILE, maxX: 20 * TILE },
      { x: 32 * TILE, speed: -1.8, minX: 30 * TILE, maxX: 35 * TILE },
      { x: 34 * TILE, speed: 1.8, minX: 30 * TILE, maxX: 35 * TILE },
    ],
    boss: { x: 51 * TILE, minX: 48 * TILE, maxX: 52 * TILE },
  },
}

/** The tiles of a level, by "column,row". */
export function createLevelTiles(level: Level): Map<string, Tile> {
  const layout = LEVELS[level]
  const tiles = new Map<string, Tile>()
  const put: PutTile = (column, row, kind, content) => tiles.set(tileKey(column, row), { column, row, kind, content })

  for (let column = 0; column < COLUMNS; column++) {
    if (layout.gaps.some(([start, end]) => column >= start && column < end)) {
      continue
    }
    put(column, 14, 'ground')
    put(column, 15, 'ground')
  }
  layout.placeTiles(put)

  return tiles
}
