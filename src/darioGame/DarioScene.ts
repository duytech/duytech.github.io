// The game world: Arcade Physics moves the robot, enemies, items, bullets and boss.
import Phaser from 'phaser'
import {
  BARRIER_X, BIG_PLAYER_HEIGHT, BOSS_BULLET_RADIUS, BOSS_BULLET_Y, BOSS_HEALTH, BOSS_HEIGHT, BOSS_JUMP_SPEED, BOSS_JUMP_WAIT_FRAMES,
  BOSS_SHOOT_DISTANCE, BOSS_SPEED, BOSS_WIDTH, BULLET_BOUNCE_SPEED, BULLET_LIFE_FRAMES, BULLET_RADIUS, BULLET_SPEED, CASTLE_X, COLUMNS,
  ENEMY_HEIGHT, GRAVITY, ENEMY_WIDTH, FINISH_SCREEN_FRAMES, FLAG_X, FRAMES_PER_SECOND, GROUND_Y, HURT_FRAMES, ITEM_POP_SPEED,
  ITEM_SIZE, ITEM_SPEED, JUMP_SPEED, LOST_SCREEN_FRAMES, MAX_BULLETS, MAX_FALL_SPEED, PLAYER_HEIGHT, PLAYER_WIDTH, ROWS,
  RUN_SPEED, SHOOT_WAIT_FRAMES, STOMP_BOUNCE_SPEED, TILE, type GameEventKind, type ItemKind, type Level, type Power, type SenseKind,
} from './darioGame.ts'
import {
  CANVAS_WIDTH, CLOUDS_WIDTH, GAME_HEIGHT, GAME_TOP, GLOW, NAVY, POINTS, SKY_CROP, VIEW_WIDTH, WORLD_HEIGHT, ZOOM,
} from './darioLayout.ts'
import { decideBotMove, type BotSense } from './darioBot.ts'
import type { DarioLink, RunPhase } from './darioGameLink.ts'
import {
  ASSET_FOLDER, BOSS_FRAME_HEIGHT, BOSS_FRAME_WIDTH, BOSS_PADDING_TOP, CASTLE_TOP, CLOUDS_HEIGHT, cloudsKey, ENEMY_FRAME_HEIGHT,
  ENEMY_FRAME_WIDTH, ENEMY_PADDING_TOP, ENEMY_SQUASHED_FRAME, FLAG_CLOTH_WIDTH, farHillsKey, HILLS_HEIGHT, ITEM_FRAME_SIZE,
  ITEM_FRAMES, levelMapKey, nearHillsKey, OBJECT_LAYER_NAME, POWERS, ROBOT_FEET_Y, ROBOT_FRAME_HEIGHT, ROBOT_FRAME_WIDTH,
  ROBOT_PADDING_X, robotFrame, skyKey, TILE_LAYER_NAME, TILESET_NAME, USED_BOX_TILE_ID, type RobotPose,
} from './darioAssets.ts'

type Sprite = Phaser.Physics.Arcade.Sprite
type Body = Phaser.Physics.Arcade.Body

/** darioGame.ts counts in steps of 1/30 second; Arcade Physics counts in seconds. */
const MILLISECONDS_PER_STEP = 1000 / FRAMES_PER_SECOND
const perSecond = (perStep: number) => perStep * FRAMES_PER_SECOND
const stepsToMilliseconds = (steps: number) => steps * MILLISECONDS_PER_STEP
const gravityPerStep = perSecond(GRAVITY)
export const GRAVITY_PER_SECOND = perSecond(gravityPerStep)

const FLAG_CLOTH_TOP = 4 * TILE + 10
const FLAG_CLOTH_BOTTOM = 13 * TILE - 60
const SLIDE_SPEED = perSecond(9)
const WALK_SPEED = perSecond(6)
const STEP_POSE_MILLISECONDS = stepsToMilliseconds(3)
const ENEMY_STEP_MILLISECONDS = stepsToMilliseconds(5)
const SQUASHED_MILLISECONDS = stepsToMilliseconds(18)
const SENSE_MILLISECONDS = stepsToMilliseconds(14)
// Longer pauses, such as a hidden tab, would make bodies jump through walls.
const MAX_DELTA_MILLISECONDS = 100
/** The camera keeps the robot's left side this far from the left edge of the view. */
const ROBOT_VIEW_X = 260
/** The zoomed camera turns around its middle, so the left edge of the view is this far right of a still object's x. */
const VIEW_INSET = (CANVAS_WIDTH - VIEW_WIDTH) / 2
/** How fast the background layers move with the camera; 1 is the speed of the world. */
const CLOUDS_SCROLL = 0.15
const FAR_HILLS_SCROLL = 0.3
const NEAR_HILLS_SCROLL = 0.5

const LEVELS: Level[] = [1, 2, 3]
const ENEMY_WALK_ANIMATION_KEY = 'enemy-walk'
const runAnimationKey = (power: Power) => `robot-${power}-run`

/** A number property of a Tiled object; Phaser keeps them as Tiled's list of names and values. */
function objectNumber(object: Phaser.Types.Tilemaps.TiledObject, name: string) {
  const properties = object.properties as { name: string; value: number }[]
  const property = properties.find((entry) => entry.name === name)

  return property!.value
}

/** Keeps a body's left side between the object's minX and maxX: it turns around at either end. */
function patrol(body: Phaser.Physics.Arcade.Body, object: Phaser.Types.Tilemaps.TiledObject) {
  const minX = objectNumber(object, 'minX')
  const maxX = objectNumber(object, 'maxX')
  const patrolArea = new Phaser.Geom.Rectangle(minX, 0, maxX - minX + body.width, ROWS * TILE)
  body.setBoundsRectangle(patrolArea)
  // The world has no top or bottom edge, so only the sides turn it around.
  body.setCollideWorldBounds(true, 1, 0)
}

const asSprite = (object: unknown) => object as Sprite
const bodyOf = (object: Phaser.GameObjects.GameObject) => object.body as Body

export class DarioScene extends Phaser.Scene {
  private link: DarioLink
  private layer!: Phaser.Tilemaps.TilemapLayer
  private levelObjects: Phaser.Types.Tilemaps.TiledObject[] = []
  private robot!: Sprite
  private coins!: Phaser.Physics.Arcade.StaticGroup
  private enemies!: Phaser.Physics.Arcade.Group
  private items!: Phaser.Physics.Arcade.Group
  private bullets!: Phaser.Physics.Arcade.Group
  private bossBullets!: Phaser.Physics.Arcade.Group
  private boss?: Sprite
  private bossHealth = BOSS_HEALTH
  private bossDefeated = false
  private bossJumpTime = 0
  private bossShootTime = 0
  private bossHealthBar!: Phaser.GameObjects.Graphics
  private barrier?: Phaser.GameObjects.Rectangle
  private flagCloth!: Phaser.GameObjects.Image
  private clouds!: Phaser.GameObjects.TileSprite
  private scanLine!: Phaser.GameObjects.Graphics
  private power: Power = 'small'
  private hurtTime = -Infinity
  private shootTime = -Infinity
  private lastSense?: { kind: SenseKind; time: number }
  private musicFrame = -1

  constructor(link: DarioLink) {
    super('world')
    this.link = link
  }

  private get state() {
    return this.link.state
  }

  private get runTime() {
    return this.state.runTime
  }

  /** Loads the files of public/dario once; later runs find them in the cache. */
  preload() {
    if (this.textures.exists('robot')) {
      return
    }
    this.load.setPath(`${import.meta.env.BASE_URL}${ASSET_FOLDER}`)
    this.load.spritesheet('robot', 'robot.png', { frameWidth: ROBOT_FRAME_WIDTH, frameHeight: ROBOT_FRAME_HEIGHT })
    this.load.spritesheet('enemy', 'enemy.png', { frameWidth: ENEMY_FRAME_WIDTH, frameHeight: ENEMY_FRAME_HEIGHT })
    this.load.spritesheet('boss', 'boss.png', { frameWidth: BOSS_FRAME_WIDTH, frameHeight: BOSS_FRAME_HEIGHT })
    this.load.spritesheet('items', 'items.png', { frameWidth: ITEM_FRAME_SIZE, frameHeight: ITEM_FRAME_SIZE })
    // Also the tilemap's tileset; its frames draw a tile that bumps up.
    this.load.spritesheet('tiles', 'tiles.png', { frameWidth: TILE, frameHeight: TILE })
    for (const name of ['castle', 'flag-cloth', 'flag-pole']) {
      this.load.image(name, `${name}.png`)
    }
    for (const level of LEVELS) {
      for (const key of [skyKey(level), cloudsKey(level), farHillsKey(level), nearHillsKey(level)]) {
        this.load.image(key, `${key}.png`)
      }
      this.load.tilemapTiledJSON(levelMapKey(level), `${levelMapKey(level)}.json`)
    }
  }

  private createAnimations() {
    if (this.anims.exists(ENEMY_WALK_ANIMATION_KEY)) {
      return
    }
    for (const power of POWERS) {
      const frames = [robotFrame(power, 'leftStep'), robotFrame(power, 'rightStep')].map((frame) => ({ key: 'robot', frame }))
      this.anims.create({ key: runAnimationKey(power), frames, frameRate: 1000 / STEP_POSE_MILLISECONDS, repeat: -1 })
    }
    const enemyFrames = this.anims.generateFrameNumbers('enemy', { start: 0, end: 1 })
    this.anims.create({ key: ENEMY_WALK_ANIMATION_KEY, frames: enemyFrames, frameRate: 1000 / ENEMY_STEP_MILLISECONDS, repeat: -1 })
    const bossFrames = this.anims.generateFrameNumbers('boss', { start: 0, end: 1 })
    this.anims.create({ key: 'boss-walk', frames: bossFrames, frameRate: 1000 / stepsToMilliseconds(6), repeat: -1 })
  }

  create() {
    const { level } = this.link.run
    this.power = 'small'
    this.hurtTime = -Infinity
    this.shootTime = -Infinity
    this.lastSense = undefined
    this.musicFrame = -1
    this.boss = undefined
    this.barrier = undefined
    this.bossHealth = BOSS_HEALTH
    this.bossDefeated = false
    this.bossJumpTime = 0
    this.bossShootTime = 0
    const previousRunId = this.state.runId
    this.link.state = { runId: previousRunId + 1, phase: 'run', score: 0, coinCount: 0, stompCount: 0, runTime: 0 }

    this.createAnimations()
    this.physics.world.setBounds(0, 0, COLUMNS * TILE, ROWS * TILE, true, true, false, false)
    const camera = this.cameras.main
    camera.setViewport(0, GAME_TOP, CANVAS_WIDTH, GAME_HEIGHT)
    camera.setZoom(ZOOM)
    // Exactly as high as the view, so the camera only moves sideways.
    camera.setBounds(0, SKY_CROP, COLUMNS * TILE, GAME_HEIGHT / ZOOM)

    this.createBackground(level)
    this.add.image(CASTLE_X - 1, CASTLE_TOP, 'castle').setOrigin(0, 0)
    this.createTiles(level)
    this.createFlag()
    this.createCoins()
    this.createEnemies()
    this.items = this.physics.add.group()
    this.bullets = this.physics.add.group()
    this.bossBullets = this.physics.add.group({ allowGravity: false })
    this.createRobot()
    // The camera follows the middle of the view, which is half a view right of the robot's place in it.
    camera.startFollow(this.robot)
    camera.setFollowOffset(-(ROBOT_PADDING_X + VIEW_WIDTH / 2 - ROBOT_VIEW_X), 0)
    this.createBoss()
    this.scanLine = this.add.graphics()
    this.addColliders()
  }

  // ---------- building the level ----------

  private createBackground(level: Level) {
    const hillsTop = WORLD_HEIGHT - HILLS_HEIGHT
    const sky = this.add.image(0, 0, skyKey(level))
    // Drifts by itself too, so it moves through its own picture instead of with the camera.
    this.clouds = this.add.tileSprite(0, 0, VIEW_WIDTH, CLOUDS_HEIGHT, cloudsKey(level))
    const farHills = this.add.image(0, hillsTop, farHillsKey(level))
    const nearHills = this.add.image(0, hillsTop, nearHillsKey(level))
    this.placeBackgroundLayer(sky, 0)
    this.placeBackgroundLayer(this.clouds, 0)
    this.placeBackgroundLayer(farHills, FAR_HILLS_SCROLL)
    this.placeBackgroundLayer(nearHills, NEAR_HILLS_SCROLL)
  }

  /** Starts the layer at the left edge of the view and moves it slower than the world, so it looks farther away. */
  private placeBackgroundLayer(layer: Phaser.GameObjects.Image | Phaser.GameObjects.TileSprite, scrollFactor: number) {
    layer.setOrigin(0, 0)
    layer.setScrollFactor(scrollFactor, 1)
    layer.x = VIEW_INSET * (1 - scrollFactor)
  }

  private createTiles(level: Level) {
    const map = this.make.tilemap({ key: levelMapKey(level) })
    const tileset = map.addTilesetImage(TILESET_NAME, 'tiles')!
    // The Canvas renderer always makes a CPU layer.
    this.layer = map.createLayer(TILE_LAYER_NAME, tileset) as Phaser.Tilemaps.TilemapLayer
    this.layer.setCollisionByProperty({ collides: true })
    this.levelObjects = map.getObjectLayer(OBJECT_LAYER_NAME)!.objects
  }

  private objectsOfType(type: string) {
    return this.levelObjects.filter((object) => object.type === type)
  }

  private createFlag() {
    this.add.image(FLAG_X - 14, 4 * TILE - 26, 'flag-pole').setOrigin(0, 0)
    this.flagCloth = this.add.image(FLAG_X + 5 - FLAG_CLOTH_WIDTH, FLAG_CLOTH_TOP, 'flag-cloth').setOrigin(0, 0)
    this.tweens.add({ targets: this.flagCloth, scaleY: 1.1, duration: 400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })
  }

  private createCoins() {
    this.coins = this.physics.add.staticGroup()
    for (const object of this.objectsOfType('coin')) {
      const coin = this.coins.create(object.x, object.y, 'items', ITEM_FRAMES.coin) as Phaser.Physics.Arcade.Image
      const body = coin.body as Phaser.Physics.Arcade.StaticBody
      body.setSize(48, 48)
      const delay = object.x! / 2
      this.tweens.add({ targets: coin, scaleX: 0.2, duration: 400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay })
    }
  }

  private createEnemies() {
    this.enemies = this.physics.add.group({ allowGravity: false })
    for (const object of this.objectsOfType('enemy')) {
      const sprite = this.enemies.create(object.x, GROUND_Y - ENEMY_FRAME_HEIGHT, 'enemy', 0) as Sprite
      sprite.setOrigin(0, 0)
      const body = bodyOf(sprite)
      body.setSize(ENEMY_WIDTH, ENEMY_HEIGHT, false)
      body.setOffset(0, ENEMY_PADDING_TOP)
      sprite.setVelocityX(perSecond(objectNumber(object, 'speed')))
      patrol(body, object)
      sprite.setData('squashed', false)
      sprite.play(ENEMY_WALK_ANIMATION_KEY)
    }
  }

  private createRobot() {
    const left = 2 * TILE
    this.robot = this.physics.add.sprite(left - ROBOT_PADDING_X, GROUND_Y - ROBOT_FEET_Y, 'robot', robotFrame('small', 'stand'))
    this.robot.setOrigin(0, 0)
    const body = bodyOf(this.robot)
    body.setSize(PLAYER_WIDTH, PLAYER_HEIGHT, false)
    body.setOffset(ROBOT_PADDING_X, ROBOT_FEET_Y - PLAYER_HEIGHT)
    body.setMaxVelocity(10_000, perSecond(MAX_FALL_SPEED))
    this.robot.setCollideWorldBounds(true)
  }

  private createBoss() {
    this.bossHealthBar = this.add.graphics()
    const [object] = this.objectsOfType('boss')
    if (!object) {
      return
    }
    // The boss turns around its middle as it falls, so its origin is the middle of the frame.
    const centerY = GROUND_Y - BOSS_HEIGHT - BOSS_PADDING_TOP + BOSS_FRAME_HEIGHT / 2
    this.boss = this.physics.add.sprite(object.x! + BOSS_WIDTH / 2, centerY, 'boss', 0)
    const body = bodyOf(this.boss)
    body.setSize(BOSS_WIDTH, BOSS_HEIGHT, false)
    body.setOffset((BOSS_FRAME_WIDTH - BOSS_WIDTH) / 2, BOSS_PADDING_TOP)
    this.boss.setVelocityX(-perSecond(BOSS_SPEED))
    patrol(body, object)
    this.boss.play('boss-walk')

    this.barrier = this.add.rectangle(BARRIER_X - 6, 6 * TILE, 12, GROUND_Y - 6 * TILE, 0xff5a8c).setOrigin(0, 0)
    this.physics.add.existing(this.barrier, true)
    this.tweens.add({ targets: this.barrier, alpha: 0.3, duration: 300, yoyo: true, repeat: -1 })
  }

  private addColliders() {
    const physics = this.physics.add
    physics.collider(this.robot, this.layer, (_robot, tile) => this.touchTile(tile as Phaser.Tilemaps.Tile))
    physics.collider(this.items, this.layer)
    physics.collider(this.bullets, this.layer, (bullet) => this.bounceBullet(asSprite(bullet)))
    physics.collider(this.bossBullets, this.layer, (bullet) => asSprite(bullet).destroy())
    physics.overlap(this.robot, this.coins, (_robot, coin) => this.collectCoin(coin as Phaser.Physics.Arcade.Image))
    physics.overlap(this.robot, this.enemies, (_robot, enemy) => this.touchEnemy(asSprite(enemy)))
    physics.overlap(this.robot, this.items, (_robot, item) => this.eatItem(asSprite(item)))
    physics.overlap(this.bullets, this.enemies, (bullet, enemy) => this.shootEnemy(asSprite(bullet), asSprite(enemy)))
    physics.overlap(this.robot, this.bossBullets, (_robot, bullet) => this.touchBossBullet(asSprite(bullet)))
    physics.overlap(this.bullets, this.bossBullets, (bullet, bossBullet) => this.clashBullets(asSprite(bullet), asSprite(bossBullet)))
    if (this.boss) {
      physics.collider(this.boss, this.layer)
      physics.overlap(this.robot, this.boss, () => this.touchBoss())
      physics.overlap(this.bullets, this.boss, (first, second) => {
        const bullet = first === this.boss ? second : first
        this.hitBoss(asSprite(bullet))
      })
    }
    if (this.barrier) {
      physics.collider(this.robot, this.barrier)
    }
  }

  // ---------- helpers ----------

  hasTile(x: number, y: number) {
    return this.layer.getTileAtWorldXY(x, y) !== null
  }

  private get robotBody() {
    return bodyOf(this.robot)
  }

  private get phase(): RunPhase {
    return this.state.phase
  }

  private isBossAlive() {
    return this.boss !== undefined && !this.bossDefeated
  }

  private isHurtBlinking() {
    return this.runTime - this.hurtTime < stepsToMilliseconds(HURT_FRAMES)
  }

  private playSound(kind: GameEventKind) {
    this.link.callbacks.onSound(kind)
  }

  private addScore(points: number) {
    this.state.score += points
  }

  /** Shows the points of an event, rising and fading above it. */
  private showPoints(kind: GameEventKind, x: number, y: number) {
    const points = POINTS[kind]
    if (!points) {
      return
    }
    const label = this.add.text(x, y - 40, points, {
      fontFamily: 'Inter, system-ui, sans-serif',
      fontStyle: '900',
      fontSize: '36px',
      color: 'white',
      stroke: NAVY,
      strokeThickness: 10,
    })
    label.setOrigin(0.5, 0.5)
    this.tweens.add({ targets: label, y: y - 40 - 72, duration: stepsToMilliseconds(24), onComplete: () => label.destroy() })
  }

  // ---------- robot ----------

  private setPower(power: Power) {
    const body = this.robotBody
    const feet = body.bottom
    const height = power === 'small' ? PLAYER_HEIGHT : BIG_PLAYER_HEIGHT
    this.power = power
    body.setSize(PLAYER_WIDTH, height, false)
    body.setOffset(ROBOT_PADDING_X, ROBOT_FEET_Y - height)
    // Moves the body, not the sprite: this runs inside a physics step, and Phaser carries the sprite along after it.
    // shortcut: growing under a low ceiling can push the robot's head into a tile; no level has one yet.
    body.position.y = feet - height
    body.updateCenter()
  }

  private hurtRobot() {
    if (this.isHurtBlinking() || this.phase !== 'run') {
      return
    }
    if (this.power === 'small') {
      this.lose()

      return
    }
    this.setPower(this.power === 'flower' ? 'big' : 'small')
    this.hurtTime = this.runTime
    this.playSound('hurt')
  }

  private lose() {
    this.state.phase = 'lost'
    this.state.endTime = this.runTime
    this.robot.setVelocity(0, 0)
    this.robotBody.enable = false
    this.playSound('lost')
    this.time.delayedCall(stepsToMilliseconds(LOST_SCREEN_FRAMES), () => this.endRun())
  }

  private endRun() {
    this.link.callbacks.onRunOver()
    this.scene.restart()
  }

  private finish() {
    const body = this.robotBody
    const bonus = Math.max(0, Math.floor((GROUND_Y - body.top) / TILE)) * 100 + 400
    this.addScore(bonus)
    this.state.phase = 'slide'
    this.state.endTime = this.runTime
    this.robot.setVelocity(0, 0)
    body.enable = false
    this.robot.setFlipX(false)
    this.robot.setAlpha(1)
    this.robot.stop()
    this.robot.setFrame(robotFrame(this.power, 'stand'))
    this.robot.x = FLAG_X - PLAYER_WIDTH + 6 - ROBOT_PADDING_X
    this.playSound('flag')
    this.link.callbacks.onLevelFinished(this.link.run.level)

    const groundY = GROUND_Y - ROBOT_FEET_Y
    const slideMilliseconds = (Math.max(0, groundY - this.robot.y) / SLIDE_SPEED) * 1000
    const clothMilliseconds = ((FLAG_CLOTH_BOTTOM - FLAG_CLOTH_TOP) / SLIDE_SPEED) * 1000
    this.tweens.add({ targets: this.flagCloth, y: FLAG_CLOTH_BOTTOM, duration: clothMilliseconds })
    this.tweens.add({
      targets: this.robot,
      y: groundY,
      duration: slideMilliseconds,
      onComplete: () => this.walkToCastle(),
    })
    this.time.delayedCall(stepsToMilliseconds(FINISH_SCREEN_FRAMES), () => this.endRun())
  }

  private walkToCastle() {
    this.state.phase = 'walk'
    const targetX = CASTLE_X + TILE - ROBOT_PADDING_X
    const walkMilliseconds = ((targetX - this.robot.x) / WALK_SPEED) * 1000
    this.robot.play(runAnimationKey(this.power))
    this.tweens.add({
      targets: this.robot,
      x: targetX,
      duration: walkMilliseconds,
      onComplete: () => {
        this.state.phase = 'done'
        this.robot.setVisible(false)
      },
    })
  }

  private shoot() {
    const waitedEnough = this.runTime - this.shootTime >= stepsToMilliseconds(SHOOT_WAIT_FRAMES)
    const hasRoom = this.bullets.countActive() < MAX_BULLETS
    if (this.power !== 'flower' || !waitedEnough || !hasRoom) {
      return
    }
    const body = this.robotBody
    const facingLeft = this.robot.flipX
    const direction = facingLeft ? -1 : 1
    const x = facingLeft ? body.left - BULLET_RADIUS : body.right + BULLET_RADIUS
    const y = body.top + body.height / 2
    const bullet = this.bullets.create(x, y, 'items', ITEM_FRAMES.bullet) as Sprite
    const frameMiddle = ITEM_FRAME_SIZE / 2
    bodyOf(bullet).setCircle(BULLET_RADIUS, frameMiddle - BULLET_RADIUS, frameMiddle - BULLET_RADIUS)
    bullet.setVelocity(direction * perSecond(BULLET_SPEED), perSecond(6))
    this.expireBullet(bullet)
    this.shootTime = this.runTime
    this.playSound('shoot')
  }

  // ---------- touches ----------

  /** A tile hit from below bumps up; a gold box gives a coin or a power-up and turns into a used box. */
  private touchTile(tile: Phaser.Tilemaps.Tile) {
    const tileBottom = tile.pixelY + TILE
    const isAbove = tileBottom <= this.robotBody.top + 1
    if (!isAbove) {
      return
    }
    const kind = tile.properties.kind as string
    const content = tile.properties.content as ItemKind | undefined
    if (kind === 'goldBox') {
      // putTileAt keeps the old tile's properties and collision, so both are set again.
      const usedBox = this.layer.putTileAt(USED_BOX_TILE_ID + 1, tile.x, tile.y)!
      usedBox.properties = { kind: 'usedBox', collides: true }
      usedBox.setCollision(true)
    }
    this.bumpTile(tile.x, tile.y)
    if (kind !== 'goldBox') {
      return
    }
    const x = (tile.x + 0.5) * TILE
    const y = tile.pixelY
    if (content) {
      this.spawnItem(content, x, y)

      return
    }
    this.addScore(200)
    this.state.coinCount += 1
    this.playSound('box')
    this.showPoints('box', x, y)
    const coin = this.add.image(x, y - 30, 'items', ITEM_FRAMES.coin)
    this.tweens.add({ targets: coin, y: y - 130, duration: stepsToMilliseconds(11), yoyo: true, onComplete: () => coin.destroy() })
  }

  /** Hides the tile while a copy of it bumps up and back; tiles in a layer cannot move by themselves. */
  private bumpTile(column: number, row: number) {
    const tile = this.layer.getTileAt(column, row)!
    if (!tile.visible) {
      return
    }
    tile.setVisible(false)
    const copy = this.add.image(tile.pixelX, tile.pixelY, 'tiles', tile.index - 1).setOrigin(0, 0)
    this.tweens.add({
      targets: copy,
      y: tile.pixelY - 14,
      duration: stepsToMilliseconds(4),
      yoyo: true,
      onComplete: () => {
        copy.destroy()
        tile.setVisible(true)
      },
    })
  }

  private spawnItem(kind: ItemKind, x: number, boxTop: number) {
    const item = this.items.create(x, boxTop - ITEM_FRAME_SIZE / 2 - 1, 'items', ITEM_FRAMES[kind]) as Sprite
    bodyOf(item).setSize(ITEM_SIZE, ITEM_SIZE, true)
    item.setData('kind', kind)
    item.setVelocity(perSecond(ITEM_SPEED), perSecond(ITEM_POP_SPEED))
  }

  private collectCoin(coin: Phaser.Physics.Arcade.Image) {
    if (this.phase !== 'run') {
      return
    }
    coin.disableBody(true, true)
    this.addScore(50)
    this.state.coinCount += 1
    this.playSound('coin')
  }

  private squashEnemy(enemy: Sprite, kind: 'stomp' | 'shot') {
    enemy.setData('squashed', true)
    const body = bodyOf(enemy)
    const centerX = body.center.x
    enemy.disableBody(false, false)
    enemy.stop()
    enemy.setFrame(ENEMY_SQUASHED_FRAME)
    this.time.delayedCall(SQUASHED_MILLISECONDS, () => enemy.destroy())
    this.addScore(100)
    this.state.stompCount += 1
    this.playSound(kind)
    this.showPoints(kind, centerX, GROUND_Y - ENEMY_HEIGHT)
  }

  private touchEnemy(enemy: Sprite) {
    if (this.phase !== 'run' || enemy.getData('squashed')) {
      return
    }
    const robotBody = this.robotBody
    const enemyTop = bodyOf(enemy).top
    const isFalling = robotBody.velocity.y > 0
    const landsOnTop = robotBody.bottom - enemyTop < 34
    if (!isFalling || !landsOnTop) {
      this.hurtRobot()

      return
    }
    this.squashEnemy(enemy, 'stomp')
    this.robot.setVelocityY(perSecond(STOMP_BOUNCE_SPEED))
  }

  private eatItem(item: Sprite) {
    if (this.phase !== 'run') {
      return
    }
    const kind = item.getData('kind') as ItemKind
    const x = item.x
    const y = item.y
    item.destroy()
    if (kind === 'flower') {
      this.setPower('flower')
    } else if (this.power === 'small') {
      this.setPower('big')
    }
    this.addScore(500)
    const eventKind = kind === 'flower' ? 'flower' : 'grow'
    this.playSound(eventKind)
    this.showPoints(eventKind, x, y - ITEM_SIZE / 2)
  }

  /** A bullet that hits nothing disappears after a while; destroying a bullet that already hit is harmless. */
  private expireBullet(bullet: Sprite) {
    this.time.delayedCall(stepsToMilliseconds(BULLET_LIFE_FRAMES), () => bullet.destroy())
  }

  private bounceBullet(bullet: Sprite) {
    const body = bodyOf(bullet)
    if (body.blocked.left || body.blocked.right) {
      bullet.destroy()

      return
    }
    if (body.blocked.down) {
      bullet.setVelocityY(perSecond(BULLET_BOUNCE_SPEED))
    }
  }

  private shootEnemy(bullet: Sprite, enemy: Sprite) {
    if (enemy.getData('squashed')) {
      return
    }
    bullet.destroy()
    this.squashEnemy(enemy, 'shot')
  }

  private touchBoss() {
    if (this.isBossAlive()) {
      this.hurtRobot()
    }
  }

  private touchBossBullet(bullet: Sprite) {
    if (this.phase !== 'run' || this.isHurtBlinking()) {
      return
    }
    bullet.destroy()
    this.hurtRobot()
  }

  private clashBullets(bullet: Sprite, bossBullet: Sprite) {
    const x = (bullet.x + bossBullet.x) / 2
    const y = (bullet.y + bossBullet.y) / 2
    bullet.destroy()
    bossBullet.destroy()
    this.playSound('clash')
    const flash = this.add.circle(x, y, 10, 0xfff0dc)
    this.tweens.add({ targets: flash, scale: 4, alpha: 0, duration: stepsToMilliseconds(8), onComplete: () => flash.destroy() })
  }

  private hitBoss(bullet: Sprite) {
    const boss = this.boss
    if (!boss || !this.isBossAlive()) {
      return
    }
    bullet.destroy()
    this.bossHealth -= 1
    const body = bodyOf(boss)
    const x = body.center.x
    const top = body.top
    this.playSound('bossHit')
    this.tweens.add({ targets: boss, alpha: 0.35, duration: stepsToMilliseconds(3), yoyo: true })
    if (this.bossHealth > 0) {
      return
    }
    this.bossDefeated = true
    body.checkCollision.none = true
    boss.setVelocity(0, perSecond(BOSS_JUMP_SPEED))
    this.tweens.add({ targets: boss, angle: 360 * 3, duration: 2000 })
    this.bossBullets.clear(true, true)
    this.barrier?.destroy()
    this.barrier = undefined
    this.addScore(1000)
    this.playSound('bossDown')
    this.showPoints('bossDown', x, top)
  }

  // ---------- each frame ----------

  update(_time: number, delta: number) {
    const stepDelta = Math.min(delta, MAX_DELTA_MILLISECONDS)
    if (this.state.endTime === undefined) {
      this.state.runTime += stepDelta
      this.playMusic()
    }
    if (this.phase === 'run') {
      this.updateRobot()
    }
    this.updateEnemies()
    this.updateItems()
    this.updateBoss()
    this.updateClouds()
  }

  private playMusic() {
    const frame = Math.floor(this.runTime / MILLISECONDS_PER_STEP)
    while (this.musicFrame < frame) {
      this.musicFrame += 1
      this.link.callbacks.onMusicStep(this.musicFrame)
    }
  }

  private livingEnemies() {
    const enemies = this.enemies.getChildren() as Sprite[]

    return enemies.filter((enemy) => enemy.active && !enemy.getData('squashed'))
  }

  private decideMove() {
    const controls = this.link.controls
    if (this.link.run.mode === 'player') {
      const held = controls.held
      const move = {
        direction: Number(held.right) - Number(held.left),
        jump: held.jump || controls.jumpTapped,
        fire: held.fire || controls.fireTapped,
      }
      controls.jumpTapped = false
      controls.fireTapped = false

      return move
    }
    const body = this.robotBody
    const goldBoxTiles = this.layer.filterTiles((tile: Phaser.Tilemaps.Tile) => tile.properties.kind === 'goldBox')
    const goldBoxes = goldBoxTiles.map((tile) => ({ column: tile.x, row: tile.y }))
    const bossBullets = this.bossBullets.getChildren() as Sprite[]
    const move = decideBotMove({
      left: body.left,
      feet: body.bottom,
      width: PLAYER_WIDTH,
      onGround: body.blocked.down,
      enemyXs: this.livingEnemies().map((enemy) => bodyOf(enemy).left),
      bossX: this.isBossAlive() ? bodyOf(this.boss!).left : undefined,
      bossBulletXs: bossBullets.map((bullet) => bullet.x),
      goldBoxes,
      hasTile: (x, y) => this.hasTile(x, y),
    })
    if (move.sense) {
      this.showSense(move.sense)
    }

    return move
  }

  private updateRobot() {
    const body = this.robotBody
    const move = this.decideMove()
    if (move.jump && body.blocked.down) {
      this.robot.setVelocityY(perSecond(JUMP_SPEED))
      this.playSound('jump')
    }
    this.robot.setVelocityX(move.direction * perSecond(RUN_SPEED))
    if (move.direction !== 0) {
      this.robot.setFlipX(move.direction < 0)
    }
    if (move.fire) {
      this.shoot()
    }

    const isRunning = body.blocked.down && move.direction !== 0
    if (isRunning) {
      // true keeps the animation going when it already plays.
      this.robot.play(runAnimationKey(this.power), true)
    } else {
      const pose: RobotPose = body.blocked.down ? 'stand' : 'jump'
      this.robot.stop()
      this.robot.setFrame(robotFrame(this.power, pose))
    }
    const blinkOff = this.isHurtBlinking() && Math.floor(this.runTime / 100) % 2 === 0
    this.robot.setAlpha(blinkOff ? 0.2 : 1)
    this.drawScanLine()

    if (body.top > ROWS * TILE) {
      this.lose()
    } else if (body.right >= FLAG_X - 4) {
      this.finish()
    }
  }

  private drawScanLine() {
    this.scanLine.clear()
    if (this.link.run.mode !== 'bot') {
      return
    }
    const body = this.robotBody
    const y = body.top + body.height * 0.35
    this.scanLine.lineStyle(3, Phaser.Display.Color.ValueToColor(GLOW).color)
    for (let i = 0; i < 6; i++) {
      const x = body.right + 4 + i * 22
      this.scanLine.lineBetween(x, y, x + 10, y)
    }
  }

  /** Marks what the bot reacts to with red corners and a name; one mark per obstacle. */
  private showSense(sense: BotSense) {
    const last = this.lastSense
    const isSameMark = last !== undefined && last.kind === sense.kind && this.runTime - last.time < SENSE_MILLISECONDS
    if (isSameMark) {
      return
    }
    this.lastSense = { kind: sense.kind, time: this.runTime }
    const marker = this.add.container(sense.x, sense.y)
    const corners = this.add.graphics()
    corners.lineStyle(6, 0xff5050)
    const radius = 50
    for (const [sideX, sideY] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const cornerX = sideX * radius
      const cornerY = sideY * radius
      corners.lineBetween(cornerX, cornerY, cornerX - sideX * 18, cornerY)
      corners.lineBetween(cornerX, cornerY, cornerX, cornerY - sideY * 18)
    }
    const name = this.add.text(0, -radius - 26, this.link.options.text.darioGame.senses[sense.kind], {
      fontFamily: 'Inter, system-ui, sans-serif',
      fontStyle: '800',
      fontSize: '28px',
      color: 'rgb(255, 230, 230)',
      stroke: 'rgb(120, 0, 0)',
      strokeThickness: 8,
    })
    name.setOrigin(0.5, 0.5)
    marker.add([corners, name])
    this.tweens.add({ targets: marker, scale: 0.66, alpha: 0, duration: SENSE_MILLISECONDS, onComplete: () => marker.destroy() })
  }

  private updateEnemies() {
    for (const enemy of this.livingEnemies()) {
      const body = bodyOf(enemy)
      enemy.setFlipX(body.velocity.x > 0)
    }
  }

  private updateItems() {
    for (const item of this.items.getChildren() as Sprite[]) {
      const body = bodyOf(item)
      // A landed power-up stays where it is.
      if (body.blocked.down) {
        item.setVelocityX(0)
      }
      if (body.top > ROWS * TILE) {
        item.destroy()
      }
    }
  }

  private updateBoss() {
    this.bossHealthBar.clear()
    const boss = this.boss
    if (!boss) {
      return
    }
    const body = bodyOf(boss)
    if (this.bossDefeated) {
      if (boss.y > ROWS * TILE + BOSS_HEIGHT) {
        boss.destroy()
        this.boss = undefined
      }

      return
    }
    const waitedToJump = this.runTime - this.bossJumpTime >= stepsToMilliseconds(BOSS_JUMP_WAIT_FRAMES)
    if (body.blocked.down && waitedToJump) {
      boss.setVelocityY(perSecond(BOSS_JUMP_SPEED))
      this.bossJumpTime = this.runTime
    }

    const distance = body.left - this.robotBody.right
    const isInRange = distance >= 0 && distance <= BOSS_SHOOT_DISTANCE
    // Fires as fast and as often as the robot does.
    const waitedToShoot = this.runTime - this.bossShootTime >= stepsToMilliseconds(SHOOT_WAIT_FRAMES)
    const hasRoom = this.bossBullets.countActive() < MAX_BULLETS
    if (this.phase === 'run' && isInRange && waitedToShoot && hasRoom) {
      const bullet = this.bossBullets.create(body.left - BOSS_BULLET_RADIUS, BOSS_BULLET_Y, 'items', ITEM_FRAMES.bossBullet) as Sprite
      const frameMiddle = ITEM_FRAME_SIZE / 2
      bodyOf(bullet).setCircle(BOSS_BULLET_RADIUS, frameMiddle - BOSS_BULLET_RADIUS, frameMiddle - BOSS_BULLET_RADIUS)
      bullet.setVelocityX(-perSecond(BULLET_SPEED))
      this.expireBullet(bullet)
      this.bossShootTime = this.runTime
      this.playSound('bossShoot')
    }
    this.drawBossHealth(body)
  }

  private drawBossHealth(body: Body) {
    const bar = this.bossHealthBar
    const x = body.left
    const barTop = body.top - 44
    const segment = (BOSS_WIDTH - 8) / BOSS_HEALTH
    bar.fillStyle(0x14142b)
    bar.fillRoundedRect(x - 4, barTop - 4, BOSS_WIDTH + 8, 22, 6)
    for (let i = 0; i < BOSS_HEALTH; i++) {
      const left = x + 4 + i * segment
      const color = i < this.bossHealth ? 0xff5050 : 0x46323c
      bar.fillStyle(color)
      bar.fillRoundedRect(left, barTop, segment - 4, 14, 3)
    }
  }

  private updateClouds() {
    const viewLeft = this.cameras.main.worldView.x
    const drift = (this.time.now / MILLISECONDS_PER_STEP) * 0.5
    this.clouds.tilePositionX = (viewLeft * CLOUDS_SCROLL + drift) % CLOUDS_WIDTH
  }
}
