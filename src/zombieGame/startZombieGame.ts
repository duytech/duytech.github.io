// Loaded on demand by the page, so Phaser stays out of the main bundle.
import Phaser from 'phaser'
import { CANVAS_HEIGHT, CANVAS_WIDTH } from './perspective.ts'
import type { ZombieLink } from './zombieGameLink.ts'
import type { LevelNumber } from './zombieLevels.ts'
import { ZombieScene } from './ZombieScene.ts'

export interface ZombieGameController {
  canvas: HTMLCanvasElement
  /** Shows the start of a level without playing it. */
  prepareLevel: (levelNumber: LevelNumber) => void
  startRun: (levelNumber: LevelNumber) => void
  setPaused: (paused: boolean) => void
  destroy: () => void
}

/** Creates the game inside parent, waiting for startRun; calls onReady once its first picture is drawn. */
export function startZombieGame(parent: HTMLElement, link: ZombieLink, onReady: (controller: ZombieGameController) => void) {
  const scene = new ZombieScene(link, () => {
    controller.canvas = game.canvas
    onReady(controller)
  })
  const game = new Phaser.Game({
    // The Canvas renderer lets the end-to-end tests read pixels, like the Dario game.
    type: Phaser.CANVAS,
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    parent,
    banner: false,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.NO_CENTER },
    // The page handles keys and dragging.
    input: { keyboard: false, mouse: false, touch: false, gamepad: false },
    audio: { noAudio: true },
    scene,
  })

  const controller: ZombieGameController = {
    canvas: game.canvas,
    prepareLevel(levelNumber) {
      scene.prepareLevel(levelNumber)
    },
    startRun(levelNumber) {
      scene.prepareLevel(levelNumber)
      scene.scene.resume()
    },
    setPaused(paused) {
      if (paused) {
        scene.scene.pause()
      } else {
        scene.scene.resume()
      }
    },
    destroy() {
      game.destroy(true)
    },
  }

  return controller
}
