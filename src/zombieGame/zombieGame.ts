// The rules of the game, without Phaser. x runs from -1 (left rail) to 1 (right rail);
// distance is how far something is ahead of the squad, which always stands at distance 0.

import { BOSSES, type BossName } from './zombieBosses.ts'
import { WEAPONS, type WeaponName } from './zombieWeapons.ts'

export const SPAWN_DISTANCE = 120
export const SCROLL_SPEED = 15
/** Half the bridge a gate panel covers: a pair has one gate left of x 0 and one right of it. */
export const GATE_HALF_WIDTH = 0.5

const START_SOLDIERS = 3
const SQUAD_SPEED = 2.4
const MAX_SQUAD_HALF_WIDTH = 0.3
/** How far ahead and behind an explosion reaches. */
const BLAST_DEPTH = 7
const PICKUP_HALF_WIDTH = 0.14
const FIRE_RATE_REWARD_FACTOR = 0.75
const DAMAGE_REWARD_FACTOR = 1.35
/** A bullet and an enemy pass each other between two steps, so hits reach this much further back. */
const HIT_MARGIN = 3

export type Gate = { operation: 'add' | 'multiply'; amount: number }
export type Reward =
  | { kind: 'soldiers'; amount: number }
  | { kind: 'fireRate' }
  | { kind: 'damage' }
  | { kind: 'weapon'; weaponName: WeaponName }
export type ZombieKind = 'zombie' | 'runner' | 'brute'
/** Slime is what a boss spits: it cannot be shot, only dodged. */
export type EnemyKind = ZombieKind | 'pillar' | 'slime' | 'boss'
export type GamePhase = 'playing' | 'won' | 'lost'

export type LevelEvent = { time: number } & (
  | { kind: 'gates'; left: Gate; right: Gate }
  | { kind: 'horde'; x: number; halfWidth: number; count: number; zombieKind?: ZombieKind; health?: number }
  | { kind: 'pillar'; x: number; health: number; reward: Reward }
  | { kind: 'pickup'; x: number; reward: Reward }
  | { kind: 'boss'; bossName: BossName; health: number }
)

interface EnemyTraits {
  shootable: boolean
  /** Every boss has its own speed instead. */
  speed: number
  halfWidth: number
  /** Soldiers lost when it reaches the squad. */
  contactLoss: number
  /** How fast it moves sideways towards the squad, once it is this near. */
  chaseSpeed: number
  chaseDistance: number
}

export const ENEMY_TRAITS: Record<EnemyKind, EnemyTraits> = {
  zombie: { shootable: true, speed: 18, halfWidth: 0.08, contactLoss: 1, chaseSpeed: 0.7, chaseDistance: 35 },
  runner: { shootable: true, speed: 30, halfWidth: 0.08, contactLoss: 1, chaseSpeed: 0.9, chaseDistance: 45 },
  brute: { shootable: true, speed: 13, halfWidth: 0.16, contactLoss: 8, chaseSpeed: 0.4, chaseDistance: 50 },
  slime: { shootable: false, speed: 32, halfWidth: 0.12, contactLoss: 7, chaseSpeed: 0, chaseDistance: 0 },
  pillar: { shootable: true, speed: 11, halfWidth: 0.38, contactLoss: 10, chaseSpeed: 0, chaseDistance: 0 },
  boss: { shootable: true, speed: 4, halfWidth: 0.45, contactLoss: Infinity, chaseSpeed: 0.12, chaseDistance: SPAWN_DISTANCE },
}

export interface Enemy {
  id: number
  kind: EnemyKind
  x: number
  distance: number
  health: number
  maxHealth: number
  reward?: Reward
  bossName?: BossName
  /** Seconds since it appeared. */
  age: number
}

export interface Bullet {
  weaponName: WeaponName
  x: number
  distance: number
  sidewaysSpeed: number
  damage: number
  piercedEnemyIds: number[]
}

/** Something on the road that the squad gets by running into it. */
export interface Pickup {
  x: number
  distance: number
  reward: Reward
}

export interface GatePair {
  distance: number
  left: Gate
  right: Gate
}

/** Something that happened in a step, for the scene to show. */
export interface GameEffect {
  kind: 'hit' | 'killed' | 'soldiersLost' | 'soldiersGained' | 'upgraded' | 'blocked' | 'exploded'
  x: number
  distance: number
  enemyKind?: EnemyKind
}

export interface GameState {
  phase: GamePhase
  time: number
  squadX: number
  soldierCount: number
  weaponName: WeaponName
  volleyTimeFactor: number
  damageFactor: number
  secondsToVolley: number
  enemies: Enemy[]
  bullets: Bullet[]
  gatePairs: GatePair[]
  pickups: Pickup[]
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
    weaponName: 'rifle',
    volleyTimeFactor: 1,
    damageFactor: 1,
    secondsToVolley: 0,
    enemies: [],
    bullets: [],
    gatePairs: [],
    pickups: [],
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

type NewEnemy = Pick<Enemy, 'x' | 'distance' | 'health' | 'reward' | 'bossName'>

function addEnemy(state: GameState, kind: EnemyKind, newEnemy: NewEnemy) {
  state.enemies.push({ ...newEnemy, id: state.nextEnemyId, kind, maxHealth: newEnemy.health, age: 0 })
  state.nextEnemyId += 1
}

function spawnHorde(state: GameState, horde: Extract<LevelEvent, { kind: 'horde' }>) {
  const zombieKind = horde.zombieKind ?? 'zombie'
  const columnWidth = ENEMY_TRAITS[zombieKind].halfWidth * 1.9
  const rowLength = columnWidth * 20
  const columns = Math.max(1, Math.floor((horde.halfWidth * 2) / columnWidth))
  for (let i = 0; i < horde.count; i++) {
    const column = i % columns
    const row = Math.floor(i / columns)
    // Uneven rows look like a crowd; the same every run, so the level stays fair.
    const sidewaysShift = Math.sin(i * 12.9) * 0.05
    const forwardShift = Math.sin(i * 78.2) * 1.5
    const columnX = (column - (columns - 1) / 2) * columnWidth
    const x = clamp(horde.x + columnX + sidewaysShift, -0.95, 0.95)
    const distance = SPAWN_DISTANCE + row * rowLength + forwardShift
    addEnemy(state, zombieKind, { x, distance, health: horde.health ?? 1 })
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
      addEnemy(state, 'pillar', { x: event.x, distance: SPAWN_DISTANCE, health: event.health, reward: event.reward })
      break
    case 'pickup':
      state.pickups.push({ x: event.x, distance: SPAWN_DISTANCE, reward: event.reward })
      break
    case 'boss':
      addEnemy(state, 'boss', { x: 0, distance: SPAWN_DISTANCE, health: event.health, bossName: event.bossName })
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
  const weapon = WEAPONS[state.weaponName]
  state.secondsToVolley += weapon.volleySeconds * state.volleyTimeFactor
  const bulletCount = Math.min(state.soldierCount, weapon.maxBullets)
  const volleyDamage = state.soldierCount * weapon.power * state.damageFactor
  const volleyWidth = squadHalfWidth(state.soldierCount) * 2
  for (let i = 0; i < bulletCount; i++) {
    const placeInVolley = (i + 0.5) / bulletCount - 0.5
    state.bullets.push({
      weaponName: state.weaponName,
      x: state.squadX + placeInVolley * volleyWidth,
      distance: 0,
      sidewaysSpeed: placeInVolley * 2 * weapon.spread,
      damage: volleyDamage / bulletCount,
      piercedEnemyIds: [],
    })
  }
}

/** The nearest living enemy the bullet reached in this step. */
function findHitEnemy(state: GameState, bullet: Bullet, previousDistance: number) {
  let nearestEnemy: Enemy | undefined
  for (const enemy of state.enemies) {
    const traits = ENEMY_TRAITS[enemy.kind]
    const canBeHit = traits.shootable && enemy.health > 0 && !bullet.piercedEnemyIds.includes(enemy.id)
    const isInPath = enemy.distance <= bullet.distance && enemy.distance >= previousDistance - HIT_MARGIN
    const isHit = canBeHit && isInPath && Math.abs(enemy.x - bullet.x) <= traits.halfWidth
    if (isHit && (!nearestEnemy || enemy.distance < nearestEnemy.distance)) {
      nearestEnemy = enemy
    }
  }

  return nearestEnemy
}

function giveReward(state: GameState, reward: Reward, effects: GameEffect[]) {
  switch (reward.kind) {
    case 'soldiers':
      state.soldierCount += reward.amount
      break
    case 'fireRate':
      state.volleyTimeFactor *= FIRE_RATE_REWARD_FACTOR
      break
    case 'damage':
      state.damageFactor *= DAMAGE_REWARD_FACTOR
      break
    case 'weapon':
      state.weaponName = reward.weaponName
      // The new weapon fires at once.
      state.secondsToVolley = 0
      break
  }
  const effectKind = reward.kind === 'soldiers' ? 'soldiersGained' : 'upgraded'
  effects.push({ kind: effectKind, x: state.squadX, distance: 0 })
}

export function isShielded(enemy: Enemy) {
  const shield = enemy.bossName && BOSSES[enemy.bossName].shield
  if (!shield) {
    return false
  }

  return enemy.age % shield.everySeconds < shield.lastsSeconds
}

/** Returns how much of the damage the enemy took. */
function damageEnemy(state: GameState, enemy: Enemy, damage: number, hitX: number, effects: GameEffect[]) {
  if (isShielded(enemy)) {
    effects.push({ kind: 'blocked', x: hitX, distance: enemy.distance })

    return damage
  }
  const dealtDamage = Math.min(enemy.health, damage)
  enemy.health -= dealtDamage
  const isKilled = enemy.health <= 0
  effects.push({ kind: isKilled ? 'killed' : 'hit', x: isKilled ? enemy.x : hitX, distance: enemy.distance, enemyKind: enemy.kind })
  if (!isKilled) {
    return dealtDamage
  }
  if (enemy.reward) {
    giveReward(state, enemy.reward, effects)
  }
  if (enemy.kind === 'boss') {
    state.phase = 'won'
  }

  return dealtDamage
}

function explode(state: GameState, bullet: Bullet, distance: number, blastHalfWidth: number, effects: GameEffect[]) {
  effects.push({ kind: 'exploded', x: bullet.x, distance })
  for (const enemy of state.enemies) {
    const traits = ENEMY_TRAITS[enemy.kind]
    const canBeHit = traits.shootable && enemy.health > 0
    const isNearSideways = Math.abs(enemy.x - bullet.x) <= blastHalfWidth + traits.halfWidth
    const isNearAhead = Math.abs(enemy.distance - distance) <= BLAST_DEPTH
    if (canBeHit && isNearSideways && isNearAhead) {
      damageEnemy(state, enemy, bullet.damage, bullet.x, effects)
    }
  }
}

function hitWithBullet(state: GameState, bullet: Bullet, enemy: Enemy, effects: GameEffect[]) {
  const weapon = WEAPONS[bullet.weaponName]
  if (weapon.blastHalfWidth > 0) {
    explode(state, bullet, enemy.distance, weapon.blastHalfWidth, effects)
    bullet.damage = 0

    return
  }
  const dealtDamage = damageEnemy(state, enemy, bullet.damage, bullet.x, effects)
  if (weapon.pierces) {
    bullet.piercedEnemyIds.push(enemy.id)
  } else {
    bullet.damage -= dealtDamage
  }
}

function moveBullets(state: GameState, seconds: number, effects: GameEffect[]) {
  for (const bullet of state.bullets) {
    const previousDistance = bullet.distance
    bullet.distance += WEAPONS[bullet.weaponName].bulletSpeed * seconds
    bullet.x += bullet.sidewaysSpeed * seconds
    let hitEnemy = findHitEnemy(state, bullet, previousDistance)
    // What is left of a strong bullet flies on into the next enemy.
    while (hitEnemy && bullet.damage > 0) {
      hitWithBullet(state, bullet, hitEnemy, effects)
      hitEnemy = findHitEnemy(state, bullet, previousDistance)
    }
  }
  state.bullets = state.bullets.filter((bullet) => bullet.damage > 0 && bullet.distance < WEAPONS[bullet.weaponName].range)
  state.enemies = state.enemies.filter((enemy) => enemy.health > 0)
}

/** True when a period of everySeconds ended in this step. */
function isTimeTo(everySeconds: number, age: number, seconds: number) {
  const finishedPeriods = Math.floor(age / everySeconds)
  const previouslyFinishedPeriods = Math.floor((age - seconds) / everySeconds)

  return finishedPeriods > previouslyFinishedPeriods
}

function attackWithBoss(state: GameState, enemy: Enemy, bossName: BossName, seconds: number) {
  const { summon, spit } = BOSSES[bossName]
  if (summon && isTimeTo(summon.everySeconds, enemy.age, seconds)) {
    for (let i = 0; i < summon.count; i++) {
      const placeInRow = (i + 0.5) / summon.count - 0.5
      addEnemy(state, 'zombie', { x: placeInRow * 1.7, distance: enemy.distance - 2, health: 1 })
    }
  }
  if (spit && isTimeTo(spit.everySeconds, enemy.age, seconds)) {
    addEnemy(state, 'slime', { x: state.squadX, distance: enemy.distance - 2, health: 1 })
  }
}

function attackWithBosses(state: GameState, seconds: number) {
  // Attacks add enemies, so the list is not walked while it grows.
  const bosses = state.enemies.filter((enemy) => enemy.kind === 'boss')
  for (const boss of bosses) {
    attackWithBoss(state, boss, boss.bossName!, seconds)
  }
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
    const speed = enemy.bossName ? BOSSES[enemy.bossName].speed : traits.speed
    enemy.age += seconds
    enemy.distance -= speed * seconds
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

function movePickups(state: GameState, seconds: number, effects: GameEffect[]) {
  const remainingPickups: Pickup[] = []
  const reach = PICKUP_HALF_WIDTH + squadHalfWidth(state.soldierCount)
  for (const pickup of state.pickups) {
    pickup.distance -= SCROLL_SPEED * seconds
    const isTouched = pickup.distance <= 0 && Math.abs(pickup.x - state.squadX) <= reach
    if (isTouched) {
      giveReward(state, pickup.reward, effects)
    } else if (pickup.distance > -6) {
      remainingPickups.push(pickup)
    }
  }
  state.pickups = remainingPickups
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
  attackWithBosses(state, seconds)
  movePickups(state, seconds, effects)
  moveGates(state, seconds, effects)
  if (state.soldierCount <= 0) {
    state.phase = 'lost'
  }

  return effects
}
