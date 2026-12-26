import { SPAWN_DISTANCE } from './zombieGame.ts'

export const CANVAS_WIDTH = 1080
export const CANVAS_HEIGHT = 1920
/** Above the canvas: the camera looks down on the bridge. */
export const HORIZON_Y = -150
/** Pixels from the middle of the bridge to a rail, at the squad. */
export const BRIDGE_HALF_WIDTH = 430

const SQUAD_Y = 1500
/** Smaller makes far things shrink faster. */
const CAMERA_DISTANCE = 55

/** Where a point on the bridge is on the canvas, and how large things there are drawn (1 at the squad). */
export function projectToScreen(x: number, distance: number) {
  const scale = CAMERA_DISTANCE / (CAMERA_DISTANCE + distance)

  return {
    x: CANVAS_WIDTH / 2 + x * BRIDGE_HALF_WIDTH * scale,
    y: HORIZON_Y + (SQUAD_Y - HORIZON_Y) * scale,
    scale,
  }
}

/** Things fade in out of the mist, and fade out once they are behind the whole squad. */
export function visibleAlpha(distance: number) {
  const farPart = (SPAWN_DISTANCE - distance) / 20
  const nearPart = (distance + 6) / 3
  const visiblePart = Math.min(farPart, nearPart)

  return Math.min(Math.max(visiblePart, 0), 1)
}
