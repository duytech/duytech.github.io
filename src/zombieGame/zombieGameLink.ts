import type { GamePhase } from './zombieGame.ts'

/** One mutable object shared by the React page and the Phaser scene. */
export interface ZombieLink {
  /** Where the player steers the squad, from -1 to 1. */
  targetX: number
  /** The held arrow key: -1, 0 or 1. */
  keyDirection: number
  onRunOver: (phase: GamePhase) => void
}
