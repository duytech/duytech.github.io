// The buttons of the game, drawn over the heads-up display.
import Phaser from 'phaser'
import type { Level } from './darioGame.ts'
import type { DarioLink } from './darioGameLink.ts'
import { CANVAS_WIDTH } from './darioLayout.ts'
import { CREAM, fitWidth, ORANGE, textStyle } from './HudScene.ts'

const LEVELS: Level[] = [1, 2, 3]
const ICON_SIZE = 112
const ICON_Y = 252
const SIDE_MARGIN = 40
const BUTTON_GAP = 20
const BUTTON_WIDTH = (CANVAS_WIDTH - 2 * SIDE_MARGIN - 2 * BUTTON_GAP) / 3
const LABEL_PADDING = 16
// Between the game area and the caption.
const LEVEL_ROW_Y = 1562
const LEVEL_BUTTON_HEIGHT = 104
// Under the caption.
const ACTION_ROW_Y = 1840
const ACTION_BUTTON_HEIGHT = 120

interface DrawnButton {
  container: Phaser.GameObjects.Container
  background: Phaser.GameObjects.Graphics
  label: Phaser.GameObjects.Text
}

interface ButtonLook {
  label: string
  enabled?: boolean
  selected?: boolean
}

/** Center of a button in a row of three. */
const columnX = (column: number) => SIDE_MARGIN + BUTTON_WIDTH / 2 + column * (BUTTON_WIDTH + BUTTON_GAP)

export class ButtonScene extends Phaser.Scene {
  private link: DarioLink
  private buttons!: Phaser.GameObjects.Container
  private soundButton!: DrawnButton
  private settingsButton!: DrawnButton
  private levelButtons!: Map<Level, DrawnButton>
  private modeButton!: DrawnButton
  private pauseButton!: DrawnButton
  private recordButton!: DrawnButton

  constructor(link: DarioLink) {
    super({ key: 'buttons', active: true })
    this.link = link
  }

  create() {
    this.buttons = this.add.container(0, 0)
    const iconInset = SIDE_MARGIN + ICON_SIZE / 2
    this.soundButton = this.createIconButton(iconInset, () => this.link.callbacks.onToggleSound())
    this.settingsButton = this.createIconButton(CANVAS_WIDTH - iconInset, () => this.link.callbacks.onOpenSettings())

    this.levelButtons = new Map()
    for (const [column, level] of LEVELS.entries()) {
      const chooseLevel = () => this.link.callbacks.onChooseLevel(level)
      const levelButton = this.createButton(columnX(column), LEVEL_ROW_Y, BUTTON_WIDTH, LEVEL_BUTTON_HEIGHT, 44, chooseLevel)
      this.levelButtons.set(level, levelButton)
    }

    this.modeButton = this.createActionButton(0, () => this.link.callbacks.onToggleMode())
    this.pauseButton = this.createActionButton(1, () => this.link.callbacks.onTogglePause())
    this.recordButton = this.createActionButton(2, () => this.link.callbacks.onStartRecording())
    this.update()
  }

  update() {
    this.pauseOrResumeWorld()
    const { soundOn, recording, unlockedLevel, paused, canRecord } = this.link.options
    // The clip records the whole canvas, so the buttons would show up in it.
    this.buttons.setVisible(!recording)
    if (recording) {
      return
    }
    const text = this.link.options.text.darioGame
    const { level: currentLevel, mode } = this.link.run
    this.showButton(this.soundButton, { label: soundOn ? '🔊' : '🔇' })
    this.showButton(this.settingsButton, { label: '⚙️' })
    for (const [level, levelButton] of this.levelButtons) {
      const unlocked = level <= unlockedLevel
      const levelText = `${text.levelButton} ${level}`
      const label = unlocked ? levelText : `🔒 ${levelText}`
      this.showButton(levelButton, { label, enabled: unlocked, selected: level === currentLevel })
    }
    this.showButton(this.modeButton, { label: mode === 'bot' ? text.play : text.watchBot })
    this.showButton(this.pauseButton, { label: paused ? text.resume : text.pause })
    this.showButton(this.recordButton, { label: text.record, enabled: canRecord })
  }

  /** Only the world stops: a paused scene ignores clicks, so the scenes with buttons keep running. */
  private pauseOrResumeWorld() {
    const { paused, settingsOpen } = this.link.options
    const shouldPause = paused || settingsOpen
    if (shouldPause && this.scene.isActive('world')) {
      this.scene.pause('world')
    }
    if (!shouldPause && this.scene.isPaused('world')) {
      this.scene.resume('world')
    }
  }

  private createIconButton(x: number, onPress: () => void) {
    return this.createButton(x, ICON_Y, ICON_SIZE, ICON_SIZE, 60, onPress)
  }

  private createActionButton(column: number, onPress: () => void) {
    return this.createButton(columnX(column), ACTION_ROW_Y, BUTTON_WIDTH, ACTION_BUTTON_HEIGHT, 44, onPress)
  }

  private createButton(x: number, y: number, width: number, height: number, fontSize: number, onPress: () => void): DrawnButton {
    const background = this.add.graphics()
    const label = this.add.text(0, 0, '', textStyle(700, fontSize, 'white')).setOrigin(0.5, 0.5)
    const container = this.add.container(x, y, [background, label])
    container.setSize(width, height)
    container.setInteractive({ useHandCursor: true })
    // On release, not on press: browsers only let a finished tap start the sound.
    container.on('pointerup', onPress)
    this.buttons.add(container)

    return { container, background, label }
  }

  private showButton(button: DrawnButton, { label, enabled = true, selected = false }: ButtonLook) {
    const { container, background } = button
    const { width, height } = container
    container.input!.enabled = enabled
    container.setAlpha(enabled ? 1 : 0.5)
    button.label.setText(label)
    fitWidth(button.label, width - 2 * LABEL_PADDING)
    background.clear()
    background.fillStyle(CREAM, 0.16)
    background.fillRoundedRect(-width / 2, -height / 2, width, height, 28)
    if (selected) {
      background.lineStyle(6, ORANGE)
      background.strokeRoundedRect(-width / 2, -height / 2, width, height, 28)
    }
  }
}
