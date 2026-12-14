// Sizes and colors of the 1080 × 1920 game screen, shared by the scenes and the asset drawings in scripts/darioAssets.
import { ROWS, TILE, type GameEvent } from '../darioGame/darioGame.ts'

export const CANVAS_WIDTH = 1080
export const CANVAS_HEIGHT = 1920

export type GameMode = 'bot' | 'player'

export const GAME_TOP = 330
export const VIEW_WIDTH = 800
export const SKY_CROP = 4 * TILE
export const ZOOM = CANVAS_WIDTH / VIEW_WIDTH
export const WORLD_HEIGHT = ROWS * TILE
export const GAME_HEIGHT = Math.floor((WORLD_HEIGHT - SKY_CROP) * ZOOM)
export const GAME_BOTTOM = GAME_TOP + GAME_HEIGHT
export const CLOUDS_WIDTH = 3000

export const NAVY = 'rgb(20, 20, 43)'
export const GLOW = 'rgb(140, 255, 240)'

export const POINTS: Partial<Record<GameEvent['kind'], string>> = { stomp: '+100', shot: '+100', box: '+200', grow: '+500', flower: '+500', bossDown: '+1000' }
