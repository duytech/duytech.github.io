// Layout of the images and maps in public/dario, shared by the scene that loads them and the script that exports them
// (scripts/darioAssets). Change a size here, then run `npm run export:dario` again.
import {
  BIG_PLAYER_HEIGHT, BOSS_HEIGHT, BOSS_WIDTH, ENEMY_HEIGHT, ENEMY_WIDTH, PLAYER_WIDTH, TILE, type ItemKind, type Level, type Power,
  type TileKind,
} from '../darioGame/darioGame.ts'

export const ASSET_FOLDER = 'dario/'

/** Space around the robot's body for its antenna, squash and feet. */
export const ROBOT_PADDING_X = 13
export const ROBOT_FRAME_WIDTH = PLAYER_WIDTH + 2 * ROBOT_PADDING_X
/** Every robot frame has the feet on this line, so small and big robots share one frame size. */
export const ROBOT_FEET_Y = BIG_PLAYER_HEIGHT + 34
export const ROBOT_FRAME_HEIGHT = ROBOT_FEET_Y + 4
export const POWERS: Power[] = ['small', 'big', 'flower']
export const ROBOT_POSES = ['stand', 'leftStep', 'rightStep', 'jump'] as const
export type RobotPose = (typeof ROBOT_POSES)[number]

/** robot.png has a row per power and a column per pose. */
export function robotFrame(power: Power, pose: RobotPose) {
  const row = POWERS.indexOf(power)
  const column = ROBOT_POSES.indexOf(pose)
  return row * ROBOT_POSES.length + column
}

export const ENEMY_PADDING_TOP = 8
export const ENEMY_FRAME_WIDTH = ENEMY_WIDTH
export const ENEMY_FRAME_HEIGHT = ENEMY_HEIGHT + ENEMY_PADDING_TOP
/** enemy.png: two walking frames, then the squashed one. */
export const ENEMY_SQUASHED_FRAME = 2

export const BOSS_PADDING_X = 8
export const BOSS_PADDING_TOP = 26
export const BOSS_FRAME_WIDTH = BOSS_WIDTH + 2 * BOSS_PADDING_X
export const BOSS_FRAME_HEIGHT = BOSS_HEIGHT + BOSS_PADDING_TOP + 4

export const ITEM_FRAME_SIZE = 64
/** items.png, one 64 by 64 frame each. */
export const ITEM_FRAMES = { mushroom: 0, flower: 1, coin: 2, bullet: 3, bossBullet: 4 } as const

/** Tiles of tiles.png in order; a tile's id in the maps is its index. Gold boxes with a power-up look like plain ones. */
export const TILESET: { kind: TileKind; isTop?: boolean; content?: ItemKind }[] = [
  { kind: 'ground', isTop: true },
  { kind: 'ground' },
  { kind: 'pillar' },
  { kind: 'stair' },
  { kind: 'brick' },
  { kind: 'goldBox' },
  { kind: 'goldBox', content: 'mushroom' },
  { kind: 'goldBox', content: 'flower' },
  { kind: 'usedBox' },
]
export const USED_BOX_TILE_ID = 8
export const TILESET_NAME = 'tiles'
export const TILE_LAYER_NAME = 'tiles'
export const OBJECT_LAYER_NAME = 'objects'
export const TILE_SIZE = TILE

export const CASTLE_TOP = 9 * TILE - 44
export const FLAG_CLOTH_WIDTH = 100
export const FLAG_CLOTH_HEIGHT = 64
export const HILLS_HEIGHT = 500
export const CLOUDS_HEIGHT = 500

export const levelMapKey = (level: Level) => `level-${level}`
export const skyKey = (level: Level) => `sky-${level}`
export const cloudsKey = (level: Level) => `clouds-${level}`
export const farHillsKey = (level: Level) => `far-hills-${level}`
export const nearHillsKey = (level: Level) => `near-hills-${level}`
