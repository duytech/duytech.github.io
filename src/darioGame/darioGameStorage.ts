import { readStorage } from '../browserStorage.ts'
import { FRAMES_PER_SECOND, type Level } from './darioGame.ts'

// X accepts videos up to 140 seconds.
export const MAX_CLIP_FRAMES = 140 * FRAMES_PER_SECOND

export const SHOW_CAPTION_KEY = 'dario-game-show-caption'
export const UNLOCKED_LEVEL_KEY = 'dario-game-unlocked-level'
export const PLAYER_NAME_KEY = 'dario-game-player-name'

export function storedUnlockedLevel(storageKey: string): Level {
  const stored = Number(readStorage(storageKey))
  return stored === 2 || stored === 3 ? stored : 1
}
