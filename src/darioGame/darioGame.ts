// Original platformer level and its rule-based bot. One step is 1/30 second.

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
export type Controls = 'bot' | { left: boolean; right: boolean; jump: boolean; fire: boolean }

export interface Tile {
  column: number
  row: number
  kind: TileKind
  bumpFrame?: number
  /** What a gold box gives instead of a coin. */
  content?: ItemKind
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

/** A power-up from a gold box; x is its middle and y its bottom. */
export interface Item {
  kind: ItemKind
  x: number
  y: number
  verticalSpeed: number
  landed: boolean
}

/** x and y are the middle of the bullet. */
export interface Bullet {
  x: number
  y: number
  horizontalSpeed: number
  verticalSpeed: number
  bornFrame: number
}

/** x is the left side and y the bottom of the boss. */
export interface Boss {
  x: number
  y: number
  speed: number
  verticalSpeed: number
  minX: number
  maxX: number
  health: number
  jumpFrame: number
  shootFrame: number
  hitFrame?: number
  defeatedFrame?: number
}

/** x and y are the middle of the shot. */
export interface BossBullet {
  x: number
  y: number
  bornFrame: number
}

export interface GameEvent {
  frame: number
  kind:
    | 'jump' | 'coin' | 'box' | 'stomp' | 'flag' | 'enter' | 'lost' | 'grow' | 'flower' | 'shoot' | 'shot' | 'hurt'
    | 'bossShoot' | 'bossHit' | 'bossDown' | 'clash'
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
  power: Power
  /** Frame the robot last lost a power; enemies cannot hurt it for a moment after. */
  hurtFrame?: number
  shootFrame: number
  /** Frame of the flag or of losing. */
  endFrame?: number
  score: number
  coinCount: number
  stompCount: number
  tiles: Map<string, Tile>
  coins: Coin[]
  enemies: Enemy[]
  items: Item[]
  boss?: Boss
  bossBullets: BossBullet[]
  bullets: Bullet[]
  events: GameEvent[]
  senses: Sense[]
}

const tileKey = (column: number, row: number) => `${column},${row}`

export const playerHeight = (game: Game) => (game.power === 'small' ? PLAYER_HEIGHT : BIG_PLAYER_HEIGHT)

export const isHurtBlinking = (game: Game) => game.hurtFrame !== undefined && game.frame - game.hurtFrame < HURT_FRAMES

export function tileAt(game: Game, x: number, y: number): Tile | undefined {
  return game.tiles.get(tileKey(Math.floor(x / TILE), Math.floor(y / TILE)))
}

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

function createTiles(layout: LevelLayout): Map<string, Tile> {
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
    power: 'small',
    shootFrame: -99,
    score: 0,
    coinCount: 0,
    stompCount: 0,
    tiles: createTiles(layout),
    coins: layout.coinCells.map(([column, row]) => ({ x: (column + 0.5) * TILE, y: (row + 0.5) * TILE, taken: false })),
    enemies: layout.enemies.map((enemy) => ({ ...enemy })),
    boss: layout.boss && {
      ...layout.boss,
      y: GROUND_Y,
      speed: -BOSS_SPEED,
      verticalSpeed: 0,
      health: BOSS_HEALTH,
      jumpFrame: 0,
      shootFrame: 0,
    },
    bossBullets: [],
    items: [],
    bullets: [],
    events: [],
    senses: [],
  }
}

/** True once the finish or lost screen has been shown long enough to start again. */
export function isRunOver(game: Game): boolean {
  if (game.endFrame === undefined) {
    return false
  }
  return game.frame - game.endFrame >= (game.phase === 'lost' ? LOST_SCREEN_FRAMES : FINISH_SCREEN_FRAMES)
}

/** What the bot wants to jump for; later checks win over earlier ones. */
function senseObstacle(game: Game): Omit<Sense, 'frame'> | undefined {
  const front = game.x + PLAYER_WIDTH
  const feet = game.y + playerHeight(game)
  let sense: Omit<Sense, 'frame'> | undefined

  if (!tileAt(game, front + 6, feet + 4)) {
    sense = { kind: 'gap', x: front + 6, y: feet + 4 }
  }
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
    if (tile.kind !== 'goldBox') {
      continue
    }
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
  if (direction === 0) {
    return
  }
  game.facingLeft = direction < 0
  game.x = Math.max(0, game.x + direction * RUN_SPEED)
  const side = direction > 0 ? game.x + PLAYER_WIDTH : game.x
  const height = playerHeight(game)
  const blocked = [2, height / 2, height - 2].some((offset) => tileAt(game, side, game.y + offset))
  if (isBossAlive(game) && game.x + PLAYER_WIDTH > BARRIER_X) {
    game.x = BARRIER_X - PLAYER_WIDTH
  }
  if (!blocked) {
    return
  }
  const column = Math.floor(side / TILE)
  game.x = direction > 0 ? column * TILE - PLAYER_WIDTH - 0.01 : (column + 1) * TILE + 0.01
}

function moveVertically(game: Game) {
  game.verticalSpeed = Math.min(game.verticalSpeed + GRAVITY, MAX_FALL_SPEED)
  game.y += game.verticalSpeed
  const wasOnGround = game.onGround
  game.onGround = false

  if (game.verticalSpeed > 0) {
    const height = playerHeight(game)
    const feet = game.y + height
    if (tileAt(game, game.x + 3, feet) || tileAt(game, game.x + PLAYER_WIDTH - 3, feet)) {
      game.y = Math.floor(feet / TILE) * TILE - height
      game.verticalSpeed = 0
      game.onGround = true
      if (!wasOnGround) {
        game.landFrame = game.frame
      }
    }
  } else if (game.verticalSpeed < 0) {
    for (const offset of [6, PLAYER_WIDTH / 2, PLAYER_WIDTH - 6]) {
      const tile = tileAt(game, game.x + offset, game.y)
      if (!tile) {
        continue
      }
      game.y = (tile.row + 1) * TILE
      game.verticalSpeed = 0
      tile.bumpFrame = game.frame
      if (tile.kind === 'goldBox' && tile.content) {
        tile.kind = 'usedBox'
        const item = { kind: tile.content, x: (tile.column + 0.5) * TILE, y: tile.row * TILE, verticalSpeed: ITEM_POP_SPEED, landed: false }
        game.items.push(item)
      } else if (tile.kind === 'goldBox') {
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
    if (enemy.squashFrame !== undefined) {
      continue
    }
    const feet = game.y + playerHeight(game)
    const touching =
      game.x + PLAYER_WIDTH > enemy.x + 6 &&
      game.x < enemy.x + ENEMY_WIDTH - 6 &&
      feet > enemyTop + 4 &&
      game.y < GROUND_Y
    if (!touching) {
      continue
    }
    if (game.verticalSpeed <= 0 || feet - enemyTop >= 34) {
      if (isHurtBlinking(game)) {
        continue
      }
      if (game.power === 'small') {
        loseGame(game)
        return
      }
      losePower(game)
      continue
    }
    enemy.squashFrame = game.frame
    game.verticalSpeed = STOMP_BOUNCE_SPEED
    game.onGround = false
    game.score += 100
    game.stompCount += 1
    addEvent(game, 'stomp', enemy.x + ENEMY_WIDTH / 2, enemyTop)
  }
}

function losePower(game: Game) {
  if (game.power === 'big') {
    game.y += BIG_PLAYER_HEIGHT - PLAYER_HEIGHT
  }
  game.power = game.power === 'flower' ? 'big' : 'small'
  game.hurtFrame = game.frame
  addEvent(game, 'hurt')
}

function eatItems(game: Game) {
  game.items = game.items.filter((item) => {
    const height = playerHeight(game)
    if (Math.abs(item.x - (game.x + PLAYER_WIDTH / 2)) >= 50) {
      return true
    }
    if (Math.abs(item.y - ITEM_SIZE / 2 - (game.y + height / 2)) >= height / 2 + ITEM_SIZE / 2) {
      return true
    }
    // shortcut: growing under a low ceiling can push the robot's head into a tile; no level has one yet.
    if (game.power === 'small') {
      game.y -= BIG_PLAYER_HEIGHT - PLAYER_HEIGHT
    }
    if (item.kind === 'flower') {
      game.power = 'flower'
    } else if (game.power === 'small') {
      game.power = 'big'
    }
    game.score += 500
    addEvent(game, item.kind === 'flower' ? 'flower' : 'grow', item.x, item.y - ITEM_SIZE)
    return false
  })
}

export const isBossAlive = (game: Game) => game.boss !== undefined && game.boss.defeatedFrame === undefined

function wantsBotShot(game: Game) {
  const front = game.x + PLAYER_WIDTH
  const isAhead = (x: number) => x - front >= 0 && x - front <= BOT_SHOOT_DISTANCE
  return game.enemies.some((enemy) => enemy.squashFrame === undefined && isAhead(enemy.x)) || (isBossAlive(game) && isAhead(game.boss!.x))
}

/** True when a boss shot is about to reach the robot, so the bot should jump over it. */
function bossBulletIsComing(game: Game) {
  const front = game.x + PLAYER_WIDTH
  return game.bossBullets.some((bullet) => bullet.x - front >= 0 && bullet.x - front <= BOT_DODGE_DISTANCE)
}

/** The boss paces, jumps now and then and fires at the robot; touching it from any side hurts. */
function moveBoss(game: Game) {
  const boss = game.boss
  if (!boss) {
    return
  }
  if (boss.defeatedFrame !== undefined) {
    boss.verticalSpeed = Math.min(boss.verticalSpeed + GRAVITY, MAX_FALL_SPEED)
    boss.y += boss.verticalSpeed
    return
  }
  boss.x += boss.speed
  if (boss.x < boss.minX || boss.x > boss.maxX) {
    boss.speed *= -1
  }
  boss.verticalSpeed = Math.min(boss.verticalSpeed + GRAVITY, MAX_FALL_SPEED)
  boss.y = Math.min(boss.y + boss.verticalSpeed, GROUND_Y)
  const onGround = boss.y === GROUND_Y
  if (onGround) {
    boss.verticalSpeed = 0
  }
  if (onGround && game.frame - boss.jumpFrame >= BOSS_JUMP_WAIT_FRAMES) {
    boss.verticalSpeed = BOSS_JUMP_SPEED
    boss.jumpFrame = game.frame
  }
  const distance = boss.x - (game.x + PLAYER_WIDTH)
  // Fires as fast and as often as the robot does.
  const canShoot = game.frame - boss.shootFrame >= SHOOT_WAIT_FRAMES && game.bossBullets.length < MAX_BULLETS
  if (game.phase === 'run' && distance >= 0 && distance <= BOSS_SHOOT_DISTANCE && canShoot) {
    game.bossBullets.push({ x: boss.x - BOSS_BULLET_RADIUS, y: BOSS_BULLET_Y, bornFrame: game.frame })
    boss.shootFrame = game.frame
    addEvent(game, 'bossShoot', boss.x, BOSS_BULLET_Y)
  }
}

function moveBossBullets(game: Game) {
  game.bossBullets = game.bossBullets.filter((bullet) => {
    bullet.x -= BULLET_SPEED
    if (game.frame - bullet.bornFrame > BULLET_LIFE_FRAMES) {
      return false
    }
    return bullet.x > 0 && !tileAt(game, bullet.x - BOSS_BULLET_RADIUS, bullet.y)
  })
}

/** A robot bullet and a boss shot that touch wipe each other out. Runs after both have moved. */
function clashBullets(game: Game) {
  // They close at most 28 pixels a step, less than the 52 they touch across, so they cannot pass through each other.
  game.bullets = game.bullets.filter((bullet) => {
    const index = game.bossBullets.findIndex(
      (bossBullet) => Math.hypot(bossBullet.x - bullet.x, bossBullet.y - bullet.y) < BULLET_RADIUS + BOSS_BULLET_RADIUS,
    )
    if (index < 0) {
      return true
    }
    const [bossBullet] = game.bossBullets.splice(index, 1)
    addEvent(game, 'clash', (bullet.x + bossBullet.x) / 2, (bullet.y + bossBullet.y) / 2)
    return false
  })
}

function hurtRobot(game: Game) {
  if (isHurtBlinking(game)) {
    return
  }
  if (game.power === 'small') {
    loseGame(game)
  } else {
    losePower(game)
  }
}

/** The boss cannot be stomped: touching it or its shots hurts like an enemy's side. */
function touchBoss(game: Game) {
  const top = game.y
  const bottom = game.y + playerHeight(game)
  const boss = game.boss
  if (boss && isBossAlive(game)) {
    const touching = game.x + PLAYER_WIDTH > boss.x + 10 && game.x < boss.x + BOSS_WIDTH - 10 && bottom > boss.y - BOSS_HEIGHT + 10 && top < boss.y
    if (touching) {
      hurtRobot(game)
    }
  }
  if (game.phase !== 'run') {
    return
  }
  const hit = game.bossBullets.findIndex(
    (bullet) =>
      bullet.x + BOSS_BULLET_RADIUS > game.x &&
      bullet.x - BOSS_BULLET_RADIUS < game.x + PLAYER_WIDTH &&
      bullet.y + BOSS_BULLET_RADIUS > top &&
      bullet.y - BOSS_BULLET_RADIUS < bottom,
  )
  if (hit < 0 || isHurtBlinking(game)) {
    return
  }
  game.bossBullets.splice(hit, 1)
  hurtRobot(game)
}

/** True when a robot bullet hits the boss; the bullet is used up. */
function hitBoss(game: Game, bullet: Bullet) {
  const boss = game.boss
  if (!boss || !isBossAlive(game)) {
    return false
  }
  const touching =
    bullet.x + BULLET_RADIUS > boss.x &&
    bullet.x - BULLET_RADIUS < boss.x + BOSS_WIDTH &&
    bullet.y + BULLET_RADIUS > boss.y - BOSS_HEIGHT &&
    bullet.y - BULLET_RADIUS < boss.y
  if (!touching) {
    return false
  }
  boss.health -= 1
  boss.hitFrame = game.frame
  addEvent(game, 'bossHit', boss.x + BOSS_WIDTH / 2, boss.y - BOSS_HEIGHT)
  if (boss.health > 0) {
    return true
  }
  boss.defeatedFrame = game.frame
  boss.verticalSpeed = BOSS_JUMP_SPEED
  game.bossBullets = []
  game.score += 1000
  addEvent(game, 'bossDown', boss.x + BOSS_WIDTH / 2, boss.y - BOSS_HEIGHT)
  return true
}

function shoot(game: Game) {
  if (game.power !== 'flower' || game.frame - game.shootFrame < SHOOT_WAIT_FRAMES || game.bullets.length >= MAX_BULLETS) {
    return
  }
  const direction = game.facingLeft ? -1 : 1
  game.bullets.push({
    x: game.facingLeft ? game.x - BULLET_RADIUS : game.x + PLAYER_WIDTH + BULLET_RADIUS,
    y: game.y + playerHeight(game) / 2,
    horizontalSpeed: direction * BULLET_SPEED,
    verticalSpeed: 6,
    bornFrame: game.frame,
  })
  game.shootFrame = game.frame
  addEvent(game, 'shoot')
}

function moveItems(game: Game) {
  for (const item of game.items) {
    // shortcut: items fly through walls; levels leave open ground where they land, add a wall check if one does not.
    if (item.landed) {
      continue
    }
    item.verticalSpeed = Math.min(item.verticalSpeed + GRAVITY, MAX_FALL_SPEED)
    item.x += ITEM_SPEED
    item.y += item.verticalSpeed
    if (item.verticalSpeed > 0 && tileAt(game, item.x, item.y)) {
      item.y = Math.floor(item.y / TILE) * TILE
      item.landed = true
    }
  }
  game.items = game.items.filter((item) => item.y <= ROWS * TILE)
}

/** Bullets bounce along the ground until they hit a wall or an enemy, or burn out. */
function moveBullets(game: Game) {
  const enemyTop = GROUND_Y - ENEMY_HEIGHT
  game.bullets = game.bullets.filter((bullet) => {
    bullet.verticalSpeed = Math.min(bullet.verticalSpeed + GRAVITY, MAX_FALL_SPEED)
    bullet.x += bullet.horizontalSpeed
    bullet.y += bullet.verticalSpeed
    // Bounce first, so a bullet dipping into the ground is not taken for one hitting a wall.
    if (bullet.verticalSpeed > 0 && tileAt(game, bullet.x, bullet.y + BULLET_RADIUS)) {
      bullet.y = Math.floor((bullet.y + BULLET_RADIUS) / TILE) * TILE - BULLET_RADIUS
      bullet.verticalSpeed = BULLET_BOUNCE_SPEED
    }
    if (tileAt(game, bullet.x + Math.sign(bullet.horizontalSpeed) * BULLET_RADIUS, bullet.y)) {
      return false
    }
    if (game.frame - bullet.bornFrame > BULLET_LIFE_FRAMES || bullet.y > ROWS * TILE) {
      return false
    }
    if (hitBoss(game, bullet)) {
      return false
    }
    const target = game.enemies.find(
      (enemy) =>
        enemy.squashFrame === undefined &&
        bullet.x + BULLET_RADIUS > enemy.x &&
        bullet.x - BULLET_RADIUS < enemy.x + ENEMY_WIDTH &&
        bullet.y + BULLET_RADIUS > enemyTop,
    )
    if (!target) {
      return true
    }
    target.squashFrame = game.frame
    game.score += 100
    game.stompCount += 1
    addEvent(game, 'shot', target.x + ENEMY_WIDTH / 2, enemyTop)
    return false
  })
}

function collectCoins(game: Game) {
  for (const coin of game.coins) {
    if (coin.taken) {
      continue
    }
    if (Math.abs(coin.x - (game.x + PLAYER_WIDTH / 2)) >= 50) {
      continue
    }
    if (Math.abs(coin.y - (game.y + playerHeight(game) / 2)) >= playerHeight(game) / 2 + 24) {
      continue
    }
    coin.taken = true
    game.score += 50
    game.coinCount += 1
    addEvent(game, 'coin', coin.x, coin.y)
  }
}

function stepRun(game: Game, controls: Controls) {
  let wantsJump: boolean
  let wantsShot: boolean
  let direction: number
  if (controls === 'bot') {
    const sense = game.onGround ? senseObstacle(game) : undefined
    if (sense) {
      game.senses.push({ frame: game.frame, ...sense })
    }
    wantsJump = sense !== undefined || (game.onGround && bossBulletIsComing(game))
    wantsShot = wantsBotShot(game)
    // Keeps its distance from a living boss and shoots from there.
    direction = isBossAlive(game) && game.boss!.x - (game.x + PLAYER_WIDTH) < BOT_BOSS_DISTANCE ? 0 : 1
  } else {
    wantsJump = controls.jump
    wantsShot = controls.fire
    direction = Number(controls.right) - Number(controls.left)
  }

  if (wantsJump && game.onGround) {
    game.verticalSpeed = JUMP_SPEED
    game.onGround = false
    addEvent(game, 'jump')
  }
  moveHorizontally(game, direction)
  moveVertically(game)
  if (wantsShot) {
    shoot(game)
  }
  touchEnemies(game)
  if (game.phase === 'run') {
    touchBoss(game)
  }
  if (game.phase === 'lost') {
    return
  }
  collectCoins(game)
  eatItems(game)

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
    const bottomY = GROUND_Y - playerHeight(game)
    game.y = Math.min(game.y + 9, bottomY)
    if (game.y >= bottomY) {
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

  moveItems(game)
  moveBoss(game)
  moveBossBullets(game)
  moveBullets(game)
  clashBullets(game)
  for (const enemy of game.enemies) {
    if (enemy.squashFrame !== undefined) {
      continue
    }
    enemy.x += enemy.speed
    if (enemy.x < enemy.minX || enemy.x > enemy.maxX) {
      enemy.speed *= -1
    }
  }
}
