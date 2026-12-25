// The rules of the game, without Phaser. x runs from -1 (left rail) to 1 (right rail);
// distance is how far something is ahead of the squad, which always stands at distance 0.

export const SPAWN_DISTANCE = 120
export const SCROLL_SPEED = 15
/** Half the bridge a gate panel covers: a pair has one gate left of x 0 and one right of it. */
export const GATE_HALF_WIDTH = 0.5

const START_SOLDIERS = 3
const SQUAD_SPEED = 2.4
const MAX_SQUAD_HALF_WIDTH = 0.3
const BULLET_SPEED = 95
/** Shorter than the bridge, so enemies come near enough to see well before they fall. */
const BULLET_RANGE = 60
const MAX_BULLETS_PER_VOLLEY = 8
const START_VOLLEY_SECONDS = 0.3
const FIRE_RATE_REWARD_FACTOR = 0.7
/** A bullet and an enemy pass each other between two steps, so hits reach this much further back. */
const HIT_MARGIN = 3

export type Gate = { operation: 'add' | 'multiply'; amount: number }
export type Reward = { kind: 'soldiers'; amount: number } | { kind: 'fireRate' }
export type EnemyKind = 'zombie' | 'pillar' | 'boss'
export type GamePhase = 'playing' | 'won' | 'lost'

export type LevelEvent = { time: number } & (
  | { kind: 'gates'; left: Gate; right: Gate }
  | { kind: 'horde'; x: number; halfWidth: number; count: number }
  | { kind: 'pillar'; x: number; health: number; reward: Reward }
  | { kind: 'boss'; health: number }
)

interface EnemyTraits {
  speed: number
  halfWidth: number
  /** Soldiers lost when it reaches the squad. */
  contactLoss: number
  /** How fast it moves sideways towards the squad, once it is this near. */
  chaseSpeed: number
  chaseDistance: number
}

export const ENEMY_TRAITS: Record<EnemyKind, EnemyTraits> = {
  zombie: { speed: 18, halfWidth: 0.08, contactLoss: 1, chaseSpeed: 0.7, chaseDistance: 35 },
  pillar: { speed: 11, halfWidth: 0.38, contactLoss: 10, chaseSpeed: 0, chaseDistance: 0 },
  boss: { speed: 4, halfWidth: 0.45, contactLoss: Infinity, chaseSpeed: 0.12, chaseDistance: SPAWN_DISTANCE },
}

export interface Enemy {
  id: number
  kind: EnemyKind
  x: number
  distance: number
  health: number
  maxHealth: number
  reward?: Reward
}

export interface Bullet {
  x: number
  distance: number
  damage: number
}

export interface GatePair {
  distance: number
  left: Gate
  right: Gate
}

/** Something that happened in a step, for the scene to show. */
export interface GameEffect {
  kind: 'hit' | 'killed' | 'soldiersLost' | 'soldiersGained' | 'fireRate'
  x: number
  distance: number
  enemyKind?: EnemyKind
}

export interface GameState {
  phase: GamePhase
  time: number
  squadX: number
  soldierCount: number
  volleySeconds: number
  secondsToVolley: number
  enemies: Enemy[]
  bullets: Bullet[]
  gatePairs: GatePair[]
  upcomingEvents: LevelEvent[]
  nextEnemyId: number
}

const clamp = (value: number, lowest: number, highest: number) => Math.min(Math.max(value, lowest), highest)

/** Moves value towards target by at most maxChange. */
function moveTowards(value: number, target: number, maxChange: number) {
  return value + clamp(target - value, -maxChange, maxChange)
}

export function createGameState(levelEvents: LevelEvent[]): GameState {
  return {
    phase: 'playing',
    time: 0,
    squadX: 0,
    soldierCount: START_SOLDIERS,
    volleySeconds: START_VOLLEY_SECONDS,
    secondsToVolley: 0,
    enemies: [],
    bullets: [],
    gatePairs: [],
    upcomingEvents: [...levelEvents],
    nextEnemyId: 1,
  }
}

export function applyGate(soldierCount: number, gate: Gate) {
  const changedCount = gate.operation === 'add' ? soldierCount + gate.amount : soldierCount * gate.amount

  return Math.max(0, Math.floor(changedCount))
}

export function squadHalfWidth(soldierCount: number) {
  const roomySize = 0.06 * Math.sqrt(soldierCount)

  return Math.min(roomySize, MAX_SQUAD_HALF_WIDTH)
}

function addEnemy(state: GameState, kind: EnemyKind, x: number, distance: number, health: number, reward?: Reward) {
  state.enemies.push({ id: state.nextEnemyId, kind, x, distance, health, maxHealth: health, reward })
  state.nextEnemyId += 1
}

function spawnHorde(state: GameState, horde: Extract<LevelEvent, { kind: 'horde' }>) {
  const columnWidth = 0.15
  const columns = Math.max(1, Math.floor((horde.halfWidth * 2) / columnWidth))
  for (let i = 0; i < horde.count; i++) {
    const column = i % columns
    const row = Math.floor(i / columns)
    // Uneven rows look like a crowd; the same every run, so the level stays fair.
    const sidewaysShift = Math.sin(i * 12.9) * 0.05
    const forwardShift = Math.sin(i * 78.2) * 1.5
    const columnX = (column - (columns - 1) / 2) * columnWidth
    const x = clamp(horde.x + columnX + sidewaysShift, -0.95, 0.95)
    addEnemy(state, 'zombie', x, SPAWN_DISTANCE + row * 3 + forwardShift, 1)
  }
}

function spawnEvent(state: GameState, event: LevelEvent) {
  switch (event.kind) {
    case 'gates':
      state.gatePairs.push({ distance: SPAWN_DISTANCE, left: event.left, right: event.right })
      break
    case 'horde':
      spawnHorde(state, event)
      break
    case 'pillar':
      addEnemy(state, 'pillar', event.x, SPAWN_DISTANCE, event.health, event.reward)
      break
    case 'boss':
      addEnemy(state, 'boss', 0, SPAWN_DISTANCE, event.health)
      break
  }
}

function spawnDueEvents(state: GameState) {
  while (state.upcomingEvents.length > 0 && state.upcomingEvents[0].time <= state.time) {
    const dueEvent = state.upcomingEvents.shift()!
    spawnEvent(state, dueEvent)
  }
}

/** A large squad fires stronger bullets instead of more of them. */
function shoot(state: GameState, seconds: number) {
  state.secondsToVolley -= seconds
  if (state.secondsToVolley > 0) {
    return
  }
  state.secondsToVolley += state.volleySeconds
  const bulletCount = Math.min(state.soldierCount, MAX_BULLETS_PER_VOLLEY)
  const damage = state.soldierCount / bulletCount
  const volleyWidth = squadHalfWidth(state.soldierCount) * 2
  for (let i = 0; i < bulletCount; i++) {
    const placeInVolley = (i + 0.5) / bulletCount - 0.5
    state.bullets.push({ x: state.squadX + placeInVolley * volleyWidth, distance: 0, damage })
  }
}

/** The nearest living enemy the bullet reached in this step. */
function findHitEnemy(state: GameState, bullet: Bullet, previousDistance: number) {
  let nearestEnemy: Enemy | undefined
  for (const enemy of state.enemies) {
    const sidewaysGap = Math.abs(enemy.x - bullet.x)
    const isInPath = enemy.distance <= bullet.distance && enemy.distance >= previousDistance - HIT_MARGIN
    const isHit = enemy.health > 0 && isInPath && sidewaysGap <= ENEMY_TRAITS[enemy.kind].halfWidth
    if (isHit && (!nearestEnemy || enemy.distance < nearestEnemy.distance)) {
      nearestEnemy = enemy
    }
  }

  return nearestEnemy
}

function giveReward(state: GameState, reward: Reward, effects: GameEffect[]) {
  if (reward.kind === 'soldiers') {
    state.soldierCount += reward.amount
    effects.push({ kind: 'soldiersGained', x: state.squadX, distance: 0 })

    return
  }
  state.volleySeconds *= FIRE_RATE_REWARD_FACTOR
  effects.push({ kind: 'fireRate', x: state.squadX, distance: 0 })
}

function damageEnemy(state: GameState, enemy: Enemy, bullet: Bullet, effects: GameEffect[]) {
  const dealtDamage = Math.min(enemy.health, bullet.damage)
  enemy.health -= dealtDamage
  bullet.damage -= dealtDamage
  const isKilled = enemy.health <= 0
  effects.push({ kind: isKilled ? 'killed' : 'hit', x: isKilled ? enemy.x : bullet.x, distance: enemy.distance, enemyKind: enemy.kind })
  if (!isKilled) {
    return
  }
  if (enemy.reward) {
    giveReward(state, enemy.reward, effects)
  }
  if (enemy.kind === 'boss') {
    state.phase = 'won'
  }
}

function moveBullets(state: GameState, seconds: number, effects: GameEffect[]) {
  for (const bullet of state.bullets) {
    const previousDistance = bullet.distance
    bullet.distance += BULLET_SPEED * seconds
    let hitEnemy = findHitEnemy(state, bullet, previousDistance)
    // What is left of a strong bullet flies on into the next enemy.
    while (hitEnemy && bullet.damage > 0) {
      damageEnemy(state, hitEnemy, bullet, effects)
      hitEnemy = findHitEnemy(state, bullet, previousDistance)
    }
  }
  state.bullets = state.bullets.filter((bullet) => bullet.damage > 0 && bullet.distance < BULLET_RANGE)
  state.enemies = state.enemies.filter((enemy) => enemy.health > 0)
}

function touchesSquad(state: GameState, enemy: Enemy) {
  const reach = ENEMY_TRAITS[enemy.kind].halfWidth + squadHalfWidth(state.soldierCount)

  // The boss fills the bridge, so nobody slips past it.
  return enemy.distance <= 0 && (enemy.kind === 'boss' || Math.abs(enemy.x - state.squadX) <= reach)
}

function moveEnemies(state: GameState, seconds: number, effects: GameEffect[]) {
  const remainingEnemies: Enemy[] = []
  for (const enemy of state.enemies) {
    const traits = ENEMY_TRAITS[enemy.kind]
    enemy.distance -= traits.speed * seconds
    if (enemy.distance < traits.chaseDistance) {
      enemy.x = moveTowards(enemy.x, state.squadX, traits.chaseSpeed * seconds)
    }
    if (touchesSquad(state, enemy)) {
      state.soldierCount = Math.max(0, state.soldierCount - traits.contactLoss)
      effects.push({ kind: 'soldiersLost', x: enemy.x, distance: 0 })
    } else if (enemy.distance > -6) {
      remainingEnemies.push(enemy)
    }
  }
  state.enemies = remainingEnemies
}

function moveGates(state: GameState, seconds: number, effects: GameEffect[]) {
  for (const gatePair of state.gatePairs) {
    gatePair.distance -= SCROLL_SPEED * seconds
    if (gatePair.distance > 0) {
      continue
    }
    const gate = state.squadX < 0 ? gatePair.left : gatePair.right
    const previousCount = state.soldierCount
    state.soldierCount = applyGate(previousCount, gate)
    const isGain = state.soldierCount >= previousCount
    effects.push({ kind: isGain ? 'soldiersGained' : 'soldiersLost', x: state.squadX, distance: 0 })
  }
  state.gatePairs = state.gatePairs.filter((gatePair) => gatePair.distance > 0)
}

/** Plays the game forward, changing state; returns what happened. */
export function advanceGame(state: GameState, seconds: number, targetX: number): GameEffect[] {
  const effects: GameEffect[] = []
  if (state.phase !== 'playing') {
    return effects
  }
  state.time += seconds
  spawnDueEvents(state)
  const furthestX = 1 - squadHalfWidth(state.soldierCount)
  const reachableX = clamp(targetX, -furthestX, furthestX)
  state.squadX = moveTowards(state.squadX, reachableX, SQUAD_SPEED * seconds)
  shoot(state, seconds)
  moveBullets(state, seconds, effects)
  if (state.phase !== 'playing') {
    return effects
  }
  moveEnemies(state, seconds, effects)
  moveGates(state, seconds, effects)
  if (state.soldierCount <= 0) {
    state.phase = 'lost'
  }

  return effects
}
