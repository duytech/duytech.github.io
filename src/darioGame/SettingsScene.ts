// The settings panel, drawn over the whole game screen while it is open.
import Phaser from 'phaser'
import { CANVAS_HEIGHT, CANVAS_WIDTH } from './darioLayout.ts'
import type { DarioLink } from './darioGameLink.ts'
import { CREAM, fitWidth, NAVY, NAVY_TEXT_COLOR, ORANGE, textStyle } from './HudScene.ts'
import './SettingsScene.css'

const PANEL = new Phaser.Geom.Rectangle(140, 600, 800, 720)
const NAME_FIELD = new Phaser.Geom.Rectangle(200, 840, 680, 120)
const CAPTION_ROW = new Phaser.Geom.Rectangle(200, 990, 680, 112)
const CLOSE_BUTTON = new Phaser.Geom.Rectangle(600, 1150, 280, 120)
const CHECKBOX_SIZE = 64
// Longer names would be squeezed too narrow in the heading of the game.
const MAX_NAME_LENGTH = 16

/** Puts an HTML control exactly over its place in the drawn panel; Phaser scales it with the canvas. */
function placeControl(control: HTMLElement, area: Phaser.Geom.Rectangle) {
  control.style.left = `${area.x}px`
  control.style.top = `${area.y}px`
  control.style.width = `${area.width}px`
  control.style.height = `${area.height}px`
}

export class SettingsScene extends Phaser.Scene {
  private link: DarioLink
  private panel!: Phaser.GameObjects.Container
  private shapes!: Phaser.GameObjects.Graphics
  private title!: Phaser.GameObjects.Text
  private nameLabel!: Phaser.GameObjects.Text
  private captionLabel!: Phaser.GameObjects.Text
  private checkMark!: Phaser.GameObjects.Text
  private closeLabel!: Phaser.GameObjects.Text
  /** The HTML controls: a visible name field, and a see-through checkbox and button over the drawn ones. */
  private controls = document.createElement('div')
  private nameInput = document.createElement('input')
  private captionCheckbox = document.createElement('input')
  private closeButton = document.createElement('button')
  private controlsElement!: Phaser.GameObjects.DOMElement
  /** What had the keyboard focus before the panel opened. */
  private opener: HTMLElement | null = null

  constructor(link: DarioLink) {
    super({ key: 'settings', active: true })
    this.link = link
  }

  create() {
    const veil = this.add.rectangle(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT, 0x000000, 0.5).setOrigin(0, 0)
    // Phaser also hears clicks on the HTML controls; the veil keeps them from the buttons under the panel.
    veil.setInteractive()
    this.shapes = this.add.graphics()
    this.title = this.createText(NAME_FIELD.x, 690, 900, 72)
    this.nameLabel = this.createText(NAME_FIELD.x, 795, 700, 46)
    this.captionLabel = this.createText(CAPTION_ROW.x + CHECKBOX_SIZE + 24, CAPTION_ROW.centerY, 700, 46)
    this.checkMark = this.createText(CAPTION_ROW.x + CHECKBOX_SIZE / 2, CAPTION_ROW.centerY, 900, 52).setOrigin(0.5, 0.5)
    this.checkMark.setText('✓')
    this.closeLabel = this.createText(CLOSE_BUTTON.centerX, CLOSE_BUTTON.centerY, 800, 48).setOrigin(0.5, 0.5)
    const texts = [this.title, this.nameLabel, this.captionLabel, this.checkMark, this.closeLabel]
    this.panel = this.add.container(0, 0, [veil, this.shapes, ...texts])
    this.panel.setVisible(false)

    this.createControls()
    this.controlsElement = this.add.dom(0, 0, this.controls).setOrigin(0, 0)
    this.controlsElement.setVisible(false)
    this.update()
  }

  update() {
    const { text, settingsOpen, showCaption } = this.link.options
    if (settingsOpen !== this.panel.visible) {
      this.panel.setVisible(settingsOpen)
      this.controlsElement.setVisible(settingsOpen)
      this.moveFocus(settingsOpen)
    }
    if (!settingsOpen) {
      return
    }
    this.title.setText(text.darioGame.settings)
    this.nameLabel.setText(text.darioGame.playerName)
    this.captionLabel.setText(text.darioGame.showCaption)
    fitWidth(this.captionLabel, CAPTION_ROW.right - this.captionLabel.x)
    this.checkMark.setVisible(showCaption)
    this.closeLabel.setText(text.darioGame.close)
    this.controls.ariaLabel = text.darioGame.settings
    this.nameInput.ariaLabel = text.darioGame.playerName
    this.captionCheckbox.ariaLabel = text.darioGame.showCaption
    this.closeButton.ariaLabel = text.darioGame.close
    this.drawShapes()
  }

  private createControls() {
    this.controls.className = 'settings-controls'
    this.controls.role = 'dialog'
    this.controls.tabIndex = -1
    this.controls.style.width = `${CANVAS_WIDTH}px`
    this.controls.style.height = `${CANVAS_HEIGHT}px`
    this.controls.addEventListener('keydown', (event) => {
      // Letters typed in the name must not move the robot.
      event.stopPropagation()
      if (event.key === 'Escape' && !event.isComposing) {
        this.link.callbacks.onCloseSettings()
      }
    })

    this.nameInput.type = 'text'
    this.nameInput.setAttribute('autocomplete', 'nickname')
    this.nameInput.maxLength = MAX_NAME_LENGTH
    placeControl(this.nameInput, NAME_FIELD)
    this.nameInput.addEventListener('input', () => this.link.callbacks.onPlayerNameChange(this.nameInput.value))

    this.captionCheckbox.type = 'checkbox'
    placeControl(this.captionCheckbox, CAPTION_ROW)
    this.captionCheckbox.addEventListener('change', () => {
      this.link.callbacks.onShowCaptionChange(this.captionCheckbox.checked)
    })

    this.closeButton.type = 'button'
    placeControl(this.closeButton, CLOSE_BUTTON)
    this.closeButton.addEventListener('click', () => this.link.callbacks.onCloseSettings())

    this.controls.append(this.nameInput, this.captionCheckbox, this.closeButton)
  }

  private moveFocus(settingsOpen: boolean) {
    if (!settingsOpen) {
      this.opener?.focus({ preventScroll: true })

      return
    }
    const { playerName, showCaption } = this.link.options
    this.nameInput.value = playerName
    this.captionCheckbox.checked = showCaption
    this.opener = document.activeElement as HTMLElement | null
    // Phaser only shows the element when it draws the next frame, and a hidden element takes no focus.
    this.controls.style.display = 'block'
    // Not the name field: that would open the keyboard of a phone at once.
    this.controls.focus({ preventScroll: true })
  }

  private createText(x: number, y: number, weight: number, size: number) {
    return this.add.text(x, y, '', textStyle(weight, size, NAVY_TEXT_COLOR)).setOrigin(0, 0.5)
  }

  private drawShapes() {
    this.shapes.clear()
    this.shapes.fillStyle(CREAM)
    this.shapes.fillRoundedRect(PANEL.x, PANEL.y, PANEL.width, PANEL.height, 40)
    const checkboxY = CAPTION_ROW.centerY - CHECKBOX_SIZE / 2
    const checkbox = new Phaser.Geom.Rectangle(CAPTION_ROW.x, checkboxY, CHECKBOX_SIZE, CHECKBOX_SIZE)
    this.drawOutline(checkbox, this.captionCheckbox)
    this.drawOutline(CLOSE_BUTTON, this.closeButton)
  }

  private drawOutline(area: Phaser.Geom.Rectangle, control: HTMLElement) {
    const focused = control.matches(':focus-visible')
    if (focused) {
      this.shapes.lineStyle(10, ORANGE)
    } else {
      this.shapes.lineStyle(4, NAVY, 0.4)
    }
    this.shapes.strokeRoundedRect(area.x, area.y, area.width, area.height, 20)
  }
}
