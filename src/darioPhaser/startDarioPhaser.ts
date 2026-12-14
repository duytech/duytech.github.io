// Loaded on demand by the page, so Phaser stays out of the main bundle.
import Phaser from 'phaser'
import { CANVAS_HEIGHT, CANVAS_WIDTH, NAVY } from '../darioGame/darioGameRenderer.ts'
import { DarioScene, GRAVITY_PER_SECOND } from './DarioScene.ts'
import type { DarioLink } from './darioPhaserLink.ts'
import { HudScene } from './HudScene.ts'

export interface DarioPhaserController {
  canvas: HTMLCanvasElement
  /** Starts the run in link.run again. */
  restart: () => void
  setPaused: (paused: boolean) => void
  destroy: () => void
}

/** Creates the game inside parent; calls onReady once its canvas exists. */
export function startDarioPhaser(parent: HTMLElement, link: DarioLink, onReady: (controller: DarioPhaserController) => void) {
  const game = new Phaser.Game({
    // The Canvas renderer lets the page read pixels and record the canvas like the Canvas version.
    type: Phaser.CANVAS,
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    parent,
    backgroundColor: NAVY,
    banner: false,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.NO_CENTER },
    physics: { default: 'arcade', arcade: { gravity: { x: 0, y: GRAVITY_PER_SECOND } } },
    // The page handles keys and touch buttons, and plays the sound itself.
    input: { keyboard: false, mouse: false, touch: false, gamepad: false },
    audio: { noAudio: true },
    scene: [new DarioScene(link), new HudScene(link)],
  })

  const scenes = ['world', 'hud']
  const controller: DarioPhaserController = {
    canvas: game.canvas,
    restart() {
      const world = game.scene.getScene('world')
      world?.scene.restart()
    },
    setPaused(paused) {
      for (const key of scenes) {
        if (paused) {
          game.scene.pause(key)
        } else {
          game.scene.resume(key)
        }
      }
    },
    destroy() {
      game.destroy(true)
    },
  }

  game.events.once(Phaser.Core.Events.READY, () => {
    controller.canvas = game.canvas
    onReady(controller)
  })
  return controller
}
