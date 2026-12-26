// Shows the state of zombieGame.ts: every frame it plays the rules forward and places the pictures again.
import Phaser from 'phaser'
import { BRIDGE_HALF_WIDTH, CANVAS_HEIGHT, CANVAS_WIDTH, HORIZON_Y, projectToScreen, visibleAlpha } from './perspective.ts'
import {
  advanceGame, applyGate, createGameState, ENEMY_TRAITS, GATE_HALF_WIDTH, SCROLL_SPEED, SPAWN_DISTANCE, squadHalfWidth, isShielded,
  type Enemy, type GameEffect, type GameState, type Gate, type GatePair, type Pickup, type Reward,
} from './zombieGame.ts'
import type { ZombieLink } from './zombieGameLink.ts'
import { LEVELS, type LevelNumber } from './zombieLevels.ts'
import { createScenery, createTextures, ZOMBIE_LOOK_COUNT } from './zombieTextures.ts'

const MAX_DRAWN_SOLDIERS = 30
const KEY_SPEED = 2
// Longer pauses would let bullets fly past enemies.
const MAX_STEP_SECONDS = 0.05
const GUN_HEIGHT = 120
/** A bullet that has just left the gun still lights it up. */
const MUZZLE_FLASH_DISTANCE = 5
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))
/** The squad is a circle on the bridge: this many distance units per unit of x. */
const DISTANCE_PER_X = 7
const STRIPE_SPACING = 12
/** Enough parts of the road to reach the top of the canvas. */
const ROAD_PART_COUNT = 48
/** Below the bottom of the canvas. */
const NEAREST_DISTANCE = -14
const RAIL_HEIGHT = 55
const POST_HEIGHT = 105
const STEPS_PER_SECOND = 7
const FRONT_DEPTH = 2000

const depthAt = (distance: number) => 1000 - distance

function gateLabel(gate: Gate) {
  if (gate.operation === 'multiply') {
    return gate.amount < 1 ? `÷${1 / gate.amount}` : `×${gate.amount}`
  }

  return gate.amount < 0 ? `−${-gate.amount}` : `+${gate.amount}`
}

const rewardPicture = (reward: Reward) => `item-${reward.kind === 'weapon' ? reward.weaponName : reward.kind}`

export class ZombieScene extends Phaser.Scene {
  private link: ZombieLink
  private onCreated: () => void
  private state: GameState = createGameState([])
  private background!: Phaser.GameObjects.Image
  private mist!: Phaser.GameObjects.Image
  private weaponBadge!: Phaser.GameObjects.Image
  private road!: Phaser.GameObjects.Graphics
  private bossHealthBar!: Phaser.GameObjects.Graphics
  // Pictures and labels are used again in the next frame; the ones left over are hidden.
  private images: Phaser.GameObjects.Image[] = []
  private usedImages = 0
  private labels: Phaser.GameObjects.Text[] = []
  private usedLabels = 0

  constructor(link: ZombieLink, onCreated: () => void) {
    super('zombie-bridge')
    this.link = link
    this.onCreated = onCreated
  }

  create() {
    createTextures(this.textures)
    const scenery = createScenery(this.textures, 1)
    this.background = this.add.image(0, 0, scenery.background).setOrigin(0, 0)
    this.road = this.add.graphics()
    this.mist = this.add.image(0, 0, scenery.mist).setOrigin(0, 0).setDepth(depthAt(SPAWN_DISTANCE))
    this.bossHealthBar = this.add.graphics().setDepth(FRONT_DEPTH)
    this.weaponBadge = this.add.image(110, CANVAS_HEIGHT - 110, 'item-rifle').setDepth(FRONT_DEPTH)
    this.drawFrame()
    // Waits for the visitor to start the run.
    this.scene.pause()
    this.onCreated()
  }

  /** Shows the start of a level. */
  prepareLevel(levelNumber: LevelNumber) {
    const scenery = createScenery(this.textures, levelNumber)
    this.background.setTexture(scenery.background)
    this.mist.setTexture(scenery.mist)
    this.state = createGameState(LEVELS[levelNumber].events)
    this.link.targetX = 0
    this.drawFrame()
  }

  update(_time: number, delta: number) {
    if (this.state.phase === 'playing') {
      const seconds = Math.min(delta / 1000, MAX_STEP_SECONDS)
      const steeredX = this.link.targetX + this.link.keyDirection * KEY_SPEED * seconds
      this.link.targetX = Phaser.Math.Clamp(steeredX, -1, 1)
      const effects = advanceGame(this.state, seconds, this.link.targetX)
      for (const effect of effects) {
        this.showEffect(effect)
      }
      if (this.state.phase !== 'playing') {
        this.link.onRunOver(this.state.phase)
      }
    }
    this.drawFrame()
  }

  private drawFrame() {
    this.usedImages = 0
    this.usedLabels = 0
    this.drawRoad()
    for (const gatePair of this.state.gatePairs) {
      this.drawGatePair(gatePair)
    }
    for (const pickup of this.state.pickups) {
      this.drawPickup(pickup)
    }
    this.bossHealthBar.clear()
    for (const enemy of this.state.enemies) {
      this.drawEnemy(enemy)
    }
    this.drawBullets()
    this.drawSquad()
    this.weaponBadge.setTexture(`item-${this.state.weaponName}`)
    for (const unusedImage of this.images.slice(this.usedImages)) {
      unusedImage.setVisible(false)
    }
    for (const unusedLabel of this.labels.slice(this.usedLabels)) {
      unusedLabel.setVisible(false)
    }
  }

  // ---------- pictures and labels ----------

  /** Stands a picture on the bridge, its bottom at x and distance. */
  private placeImage(name: string, x: number, distance: number) {
    let image = this.images[this.usedImages]
    if (!image) {
      image = this.add.image(0, 0, name)
      this.images.push(image)
    }
    this.usedImages += 1
    const place = projectToScreen(x, distance)
    image.setTexture(name)
    image.setOrigin(0.5, 1)
    image.setPosition(place.x, place.y)
    image.setScale(place.scale)
    image.setRotation(0)
    image.setAlpha(visibleAlpha(distance))
    image.setBlendMode(Phaser.BlendModes.NORMAL)
    image.setDepth(depthAt(distance))
    image.setVisible(true)

    return image
  }

  /** Writes on something at x and distance, height pixels above the bridge. */
  private placeLabel(content: string, x: number, distance: number, height: number, fontSize: number) {
    let label = this.labels[this.usedLabels]
    if (!label) {
      label = this.add.text(0, 0, '', {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontStyle: '900',
        fontSize: '120px',
        color: 'white',
        stroke: '#14142b',
        strokeThickness: 18,
      })
      label.setOrigin(0.5, 0.5)
      this.labels.push(label)
    }
    this.usedLabels += 1
    const place = projectToScreen(x, distance)
    label.setText(content)
    label.setPosition(place.x, place.y - height * place.scale)
    label.setScale((place.scale * fontSize) / 120)
    label.setAlpha(visibleAlpha(distance))
    label.setDepth(depthAt(distance) + 0.5)
    label.setVisible(true)
  }

  // ---------- the bridge ----------

  /** Everything that moves towards the squad with the road shows that the squad runs. */
  private drawRoad() {
    this.road.clear()
    const travelled = this.state.time * SCROLL_SPEED
    const firstPart = Math.floor(travelled / STRIPE_SPACING) - 1
    // From far to near, so near posts cover far ones.
    for (let i = ROAD_PART_COUNT; i >= 0; i--) {
      const partNumber = firstPart + i
      const start = partNumber * STRIPE_SPACING - travelled
      this.drawRoadPart(partNumber, start)
    }
  }

  private drawRoadPart(partNumber: number, start: number) {
    const middle = start + STRIPE_SPACING / 2
    const end = start + STRIPE_SPACING
    // Patches of newer asphalt, at a place that depends only on their number.
    const patchX = Math.sin(partNumber * 12.9) * 0.7
    const patchHalfWidth = 0.1 + Math.abs(Math.sin(partNumber * 4.7)) * 0.14
    this.drawStripe(patchX, patchHalfWidth, start + 2, middle + 3, 0x4c484e, 0.16)
    this.drawStripe(0, 1, start, start + 0.5, 0x3a363c, 0.28)
    this.drawStripe(-0.03, 0.018, start, middle, 0xf0c45a)
    this.drawStripe(0.03, 0.018, start, middle, 0xf0c45a)
    for (const side of [-1, 1]) {
      this.drawStripe(side * 0.965, 0.035, start, middle, 0xf2b632)
      this.drawStripe(side * 0.965, 0.035, middle, end, 0x2a2730)
      this.drawRail(side, start, end)
    }
    const hasPost = partNumber % 2 === 0
    if (hasPost) {
      this.drawPost(-1, middle)
      this.drawPost(1, middle)
    }
  }

  private drawStripe(x: number, halfWidth: number, nearDistance: number, farDistance: number, color: number, alpha = 1) {
    this.fillOnBridge(color, alpha, [
      [x - halfWidth, nearDistance, 0],
      [x + halfWidth, nearDistance, 0],
      [x + halfWidth, farDistance, 0],
      [x - halfWidth, farDistance, 0],
    ])
  }

  /** A steel wall along the road: the side that faces the road, and its lit top. */
  private drawRail(side: number, start: number, end: number) {
    const innerX = side * 1.01
    const outerX = side * 1.1
    this.fillOnBridge(side < 0 ? 0x6b6470 : 0x4d4854, 1, [
      [innerX, start, 0],
      [innerX, end, 0],
      [innerX, end, RAIL_HEIGHT],
      [innerX, start, RAIL_HEIGHT],
    ])
    this.fillOnBridge(0xa79fa9, 1, [
      [innerX, start, RAIL_HEIGHT],
      [innerX, end, RAIL_HEIGHT],
      [outerX, end, RAIL_HEIGHT],
      [outerX, start, RAIL_HEIGHT],
    ])
  }

  private drawPost(side: number, distance: number) {
    const innerX = side * 0.99
    const outerX = side * 1.15
    const back = distance + 2.5
    this.fillOnBridge(0x3b3843, 1, [
      [innerX, distance, 0],
      [outerX, distance, 0],
      [outerX, distance, POST_HEIGHT],
      [innerX, distance, POST_HEIGHT],
    ])
    this.fillOnBridge(0x2c2a33, 1, [
      [innerX, distance, 0],
      [innerX, back, 0],
      [innerX, back, POST_HEIGHT],
      [innerX, distance, POST_HEIGHT],
    ])
    this.fillOnBridge(0x77717f, 1, [
      [innerX, distance, POST_HEIGHT],
      [outerX, distance, POST_HEIGHT],
      [outerX, back, POST_HEIGHT],
      [innerX, back, POST_HEIGHT],
    ])
  }

  /** Fills a shape whose corners are given as x, distance and height above the road. */
  private fillOnBridge(color: number, alpha: number, corners: [number, number, number][]) {
    const outline = corners.map(([x, distance, height]) => {
      const place = projectToScreen(x, Math.max(distance, NEAREST_DISTANCE))

      return new Phaser.Math.Vector2(place.x, place.y - height * place.scale)
    })
    this.road.fillStyle(color, alpha)
    this.road.fillPoints(outline, true)
  }

  // ---------- things on the bridge ----------

  private drawGatePair(gatePair: GatePair) {
    this.drawGate(gatePair.left, -GATE_HALF_WIDTH, gatePair.distance)
    this.drawGate(gatePair.right, GATE_HALF_WIDTH, gatePair.distance)
  }

  private drawGate(gate: Gate, x: number, distance: number) {
    const testCount = 100
    const isGood = applyGate(testCount, gate) >= testCount
    this.placeImage(isGood ? 'goodGate' : 'badGate', x, distance)
    this.placeLabel(gateLabel(gate), x, distance, 145, 150)
  }

  private drawPickup(pickup: Pickup) {
    const hoverHeight = 35 + Math.sin(this.state.time * 5) * 14
    this.placeShadow(pickup.x, pickup.distance, 0.13)
    const item = this.placeImage(rewardPicture(pickup.reward), pickup.x, pickup.distance)
    item.y -= hoverHeight * item.scale
  }

  private drawPillar(pillar: Enemy, reward: Reward) {
    this.placeImage('pillar', pillar.x, pillar.distance)
    this.placeLabel(String(Math.ceil(pillar.health)), pillar.x, pillar.distance, 195, 125)
    if (reward.kind === 'soldiers') {
      this.placeLabel(`+${reward.amount}`, pillar.x, pillar.distance, 710, 105)

      return
    }
    const item = this.placeImage(rewardPicture(reward), pillar.x, pillar.distance)
    item.y -= 640 * item.scale
  }

  private drawBoss(boss: Enemy, sway: number) {
    const image = this.placeImage(`boss-${boss.bossName}`, boss.x, boss.distance)
    image.setRotation(sway * 0.04)
    if (isShielded(boss)) {
      const shield = this.placeImage('shield', boss.x, boss.distance)
      shield.y += 30 * shield.scale
      shield.setDepth(depthAt(boss.distance) + 0.3)
    }
    this.drawBossHealth(boss)
  }

  private drawEnemy(enemy: Enemy) {
    this.placeShadow(enemy.x, enemy.distance, ENEMY_TRAITS[enemy.kind].halfWidth)
    if (enemy.kind === 'pillar') {
      this.drawPillar(enemy, enemy.reward!)

      return
    }
    // Every enemy sways at its own moment.
    const swayTime = this.state.time * 5 + enemy.id * 1.7
    const sway = Math.sin(swayTime)
    if (enemy.kind === 'boss') {
      this.drawBoss(enemy, sway)

      return
    }
    const image = this.placeImage(this.enemyPicture(enemy), enemy.x, enemy.distance)
    if (enemy.kind === 'slime') {
      // It flies up from the mouth and comes down on the squad.
      image.y -= Math.max(enemy.distance, 0) * 5 * image.scale

      return
    }
    image.setRotation(sway * 0.09)
    if (enemy.kind === 'brute') {
      this.placeLabel(String(Math.ceil(enemy.health)), enemy.x, enemy.distance, 355, 70)
    }
  }

  /** Each zombie keeps its look; its feet move at its own moment. */
  private enemyPicture(enemy: Enemy) {
    if (enemy.kind === 'slime') {
      return 'slime'
    }
    const stepsPerSecond = enemy.kind === 'runner' ? STEPS_PER_SECOND * 1.8 : STEPS_PER_SECOND
    const walkedSteps = Math.floor(this.state.time * stepsPerSecond + enemy.id * 0.37)
    const step = walkedSteps % 2
    if (enemy.kind === 'zombie') {
      const lookNumber = enemy.id % ZOMBIE_LOOK_COUNT

      return `zombie-${lookNumber}-${step}`
    }

    return `${enemy.kind}-${step}`
  }

  /** A soft shadow on the road under something that is halfWidth wide in x. */
  private placeShadow(x: number, distance: number, halfWidth: number) {
    const shadow = this.placeImage('shadow', x, distance)
    const shadowSize = (halfWidth * BRIDGE_HALF_WIDTH) / 65
    shadow.setOrigin(0.5, 0.6)
    shadow.setScale(shadow.scale * shadowSize)
    shadow.setDepth(1)
  }

  private drawBossHealth(boss: Enemy) {
    const width = 760
    const left = (CANVAS_WIDTH - width) / 2
    const top = 90
    const remainingPart = boss.health / boss.maxHealth
    this.bossHealthBar.fillStyle(0x14142b)
    this.bossHealthBar.fillRoundedRect(left - 8, top - 8, width + 16, 56, 20)
    this.bossHealthBar.fillStyle(0xe0322f)
    this.bossHealthBar.fillRect(left, top, width * remainingPart, 40)
    this.bossHealthBar.fillStyle(0xffffff, 0.3)
    this.bossHealthBar.fillRect(left, top + 5, width * remainingPart, 10)
  }

  private drawBullets() {
    for (const bullet of this.state.bullets) {
      // Shown a little apart, so a volley does not look like a fence.
      const shownDistance = bullet.distance + Math.sin(bullet.x * 90) * 3
      const image = this.placeImage(`bullet-${bullet.weaponName}`, bullet.x, shownDistance)
      // Points at the far end of the bridge, where all straight lines meet.
      const sidewaysOffset = image.x - CANVAS_WIDTH / 2
      const downwardOffset = image.y - HORIZON_Y
      image.setRotation(-Math.atan2(sidewaysOffset, downwardOffset))
      image.y -= GUN_HEIGHT * image.scale
      if (bullet.weaponName !== 'rocket') {
        image.setBlendMode(Phaser.BlendModes.ADD)
      }
      if (bullet.distance < MUZZLE_FLASH_DISTANCE) {
        this.placeMuzzleFlash(bullet.x)
      }
    }
  }

  private placeMuzzleFlash(x: number) {
    const flash = this.placeImage('burst', x, 0)
    flash.setOrigin(0.5, 0.5)
    flash.y -= GUN_HEIGHT + 70
    flash.setScale(0.45)
    flash.setBlendMode(Phaser.BlendModes.ADD)
  }

  private drawSquad() {
    const { soldierCount, squadX, time, weaponName } = this.state
    const drawnCount = Math.min(soldierCount, MAX_DRAWN_SOLDIERS)
    const halfWidth = squadHalfWidth(soldierCount)
    this.placeShadow(squadX, 0, halfWidth + 0.08)
    for (let i = 0; i < drawnCount; i++) {
      // A sunflower pattern fills a circle evenly for any number of soldiers.
      const radius = halfWidth * Math.sqrt((i + 0.5) / drawnCount)
      const angle = i * GOLDEN_ANGLE
      const x = squadX + Math.cos(angle) * radius
      const distance = Math.sin(angle) * radius * DISTANCE_PER_X
      const walkedSteps = Math.floor(time * STEPS_PER_SECOND + i * 0.37)
      this.placeImage(`soldier-${weaponName}-${walkedSteps % 2}`, x, distance)
    }
    if (soldierCount > 0) {
      this.placeLabel(String(soldierCount), squadX, 0, 280 + halfWidth * BRIDGE_HALF_WIDTH * 0.6, 95)
      this.labels[this.usedLabels - 1].setDepth(FRONT_DEPTH)
    }
  }

  // ---------- effects ----------

  private showEffect(effect: GameEffect) {
    switch (effect.kind) {
      case 'hit':
        this.showBurst(effect, 0.4)
        break
      case 'killed':
        this.showKill(effect)
        break
      case 'blocked':
        this.showRing(effect, 0x8fe9ff)
        break
      case 'exploded':
        this.showBurst(effect, 4)
        this.showRing(effect, 0xffa040)
        break
      case 'soldiersLost':
        this.cameras.main.shake(120, 0.006)
        this.showBurst(effect, 1.5)
        break
      case 'soldiersGained':
        this.showRing(effect, 0x6fe0ff)
        break
      case 'upgraded':
        this.showRing(effect, 0xffd34d)
        break
    }
  }

  private showKill(effect: GameEffect) {
    const isZombie = effect.enemyKind === 'zombie' || effect.enemyKind === 'runner'
    this.showBurst(effect, isZombie ? 1.3 : 5)
    if (isZombie) {
      this.showThrownZombie(effect)
    }
  }

  private showBurst(effect: GameEffect, size: number) {
    const place = projectToScreen(effect.x, effect.distance)
    const burst = this.add.image(place.x, place.y - 80 * place.scale, 'burst')
    burst.setBlendMode(Phaser.BlendModes.ADD)
    burst.setRotation(Math.random() * Math.PI)
    burst.setDepth(depthAt(effect.distance) + 1)
    burst.setScale(place.scale * size * 0.5)
    this.tweens.add({ targets: burst, scale: place.scale * size, alpha: 0, duration: 260, onComplete: () => burst.destroy() })
  }

  /** A hit zombie flies back and spins away. */
  private showThrownZombie(effect: GameEffect) {
    const place = projectToScreen(effect.x, effect.distance)
    const lookNumber = Phaser.Math.Between(0, ZOMBIE_LOOK_COUNT - 1)
    const zombie = this.add.image(place.x, place.y - 90 * place.scale, `zombie-${lookNumber}-0`)
    zombie.setDepth(depthAt(effect.distance))
    zombie.setScale(place.scale)
    const sidewaysThrow = Phaser.Math.Between(-90, 90) * place.scale
    this.tweens.add({
      targets: zombie,
      x: place.x + sidewaysThrow,
      y: zombie.y - 130 * place.scale,
      angle: sidewaysThrow * 3,
      alpha: 0,
      duration: 380,
      ease: 'Quad.easeOut',
      onComplete: () => zombie.destroy(),
    })
  }

  private showRing(effect: GameEffect, color: number) {
    const place = projectToScreen(effect.x, effect.distance)
    const ring = this.add.ellipse(place.x, place.y, 240 * place.scale, 100 * place.scale)
    ring.setStrokeStyle(14 * place.scale, color)
    ring.setDepth(FRONT_DEPTH)
    this.tweens.add({ targets: ring, scale: 2, alpha: 0, duration: 450, onComplete: () => ring.destroy() })
  }
}
