// Loaded on demand by the page, so Phaser stays out of the main bundle.
import Phaser from 'phaser'
import { ButtonScene } from './ButtonScene.ts'
import { CANVAS_HEIGHT, CANVAS_WIDTH, NAVY } from './darioLayout.ts'
import { DarioScene, GRAVITY_PER_SECOND } from './DarioScene.ts'
import type { DarioLink } from './darioGameLink.ts'
import { HudScene } from './HudScene.ts'
import { SettingsScene } from './SettingsScene.ts'

export interface DarioGameController {
  canvas: HTMLCanvasElement
  /** Starts the run in link.run again. */
  restart: () => void
  destroy: () => void
}

/** Creates the game inside parent; calls onReady once its canvas exists. */
export function startDarioGame(parent: HTMLElement, link: DarioLink, onReady: (controller: DarioGameController) => void) {
  const game = new Phaser.Game({
    // The Canvas renderer lets the page read pixels and record the canvas.
    type: Phaser.CANVAS,
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    parent,
    backgroundColor: NAVY,
    banner: false,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.NO_CENTER },
    physics: { default: 'arcade', arcade: { gravity: { x: 0, y: GRAVITY_PER_SECOND } } },
    // The page handles keys and touch buttons, and plays the sound itself.
    // Taps reach the buttons in the canvas as mouse events; Phaser's own touch input would stop the page from scrolling.
    input: {
      keyboard: false,
      mouse: { preventDefaultDown: false, preventDefaultWheel: false },
      touch: false,
      gamepad: false,
    },
    audio: { noAudio: true },
    // For the controls of the settings panel.
    dom: { createContainer: true },
    scene: [new DarioScene(link), new HudScene(link), new ButtonScene(link), new SettingsScene(link)],
  })

  const controller: DarioGameController = {
    canvas: game.canvas,
    restart() {
      const world = game.scene.getScene('world')
      world?.scene.restart()
    },
    destroy() {
      game.destroy(true)
    },
  }

  game.events.once(Phaser.Core.Events.READY, () => {
    controller.canvas = game.canvas
    // The page may move the canvas, and Phaser would look for the pointer at the old place.
    game.canvas.addEventListener('mousemove', () => game.scale.updateBounds(), true)
    game.canvas.addEventListener('mousedown', () => game.scale.updateBounds(), true)
    onReady(controller)
  })

  return controller
}
