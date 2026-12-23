// Everything drawn around and over the game area: heading, status bar, caption and finish banner.
import Phaser from 'phaser'
import { FRAMES_PER_SECOND } from './darioGame.ts'
import { CANVAS_WIDTH, GAME_BOTTOM, GAME_HEIGHT, GAME_TOP } from './darioLayout.ts'
import type { Dictionary } from '../i18n.ts'
import type { DarioLink } from './darioGameLink.ts'

const FONT_FAMILY = 'Inter, system-ui, sans-serif'
export const NAVY = 0x14142b
export const NAVY_TEXT_COLOR = 'rgb(20, 20, 43)'
export const ORANGE = 0xff8c42
export const CREAM = 0xfff4e6
const MAX_TEXT_WIDTH = CANVAS_WIDTH - 80
const CAPTION_Y = 1690
const MILLISECONDS_PER_STEP = 1000 / FRAMES_PER_SECOND

export function textStyle(weight: number, size: number, color: string): Phaser.Types.GameObjects.Text.TextStyle {
  return { fontFamily: FONT_FAMILY, fontStyle: String(weight), fontSize: `${size}px`, color }
}

/** Shrinks a text that is wider than allowed, like fillText with a maximum width. */
export function fitWidth(text: Phaser.GameObjects.Text, maxWidth = MAX_TEXT_WIDTH) {
  const scale = Math.min(1, maxWidth / text.width)
  text.setScale(scale, 1)
}

const seconds = (milliseconds: number) => `${(Math.max(0, milliseconds) / 1000).toFixed(1)}s`

export class HudScene extends Phaser.Scene {
  private link: DarioLink
  private runId = 0
  private heading!: Phaser.GameObjects.Text
  private levelName!: Phaser.GameObjects.Text
  private score!: Phaser.GameObjects.Text
  private coinCount!: Phaser.GameObjects.Text
  private timer!: Phaser.GameObjects.Text
  private caption!: Phaser.GameObjects.Container
  private captionBox!: Phaser.GameObjects.Graphics
  private captionText!: Phaser.GameObjects.Text
  private banner?: Phaser.GameObjects.Container

  constructor(link: DarioLink) {
    // Active from the start, beside the world scene.
    super({ key: 'hud', active: true })
    this.link = link
  }

  create() {
    this.heading = this.add.text(CANVAS_WIDTH / 2, 130, '', textStyle(900, 74, 'white')).setOrigin(0.5, 0.5)
    this.levelName = this.add.text(CANVAS_WIDTH / 2, 218, '', textStyle(700, 38, 'rgb(255, 140, 66)')).setOrigin(0.5, 0.5)
    const lines = this.add.graphics()
    lines.fillStyle(ORANGE)
    lines.fillRect(0, GAME_TOP - 6, CANVAS_WIDTH, 6)
    lines.fillRect(0, GAME_BOTTOM, CANVAS_WIDTH, 6)

    const middle = GAME_TOP + 52
    const statusBar = this.add.graphics()
    statusBar.fillStyle(NAVY, 0.67)
    statusBar.fillRoundedRect(24, GAME_TOP + 18, CANVAS_WIDTH - 48, 68, 34)
    statusBar.fillStyle(0xffcc00)
    statusBar.lineStyle(3, 0xc88c00)
    statusBar.fillCircle(464, middle, 16)
    statusBar.strokeCircle(464, middle, 14.5)
    this.score = this.add.text(60, middle, '', textStyle(800, 34, 'white')).setOrigin(0, 0.5)
    this.coinCount = this.add.text(492, middle, '', textStyle(800, 34, 'white')).setOrigin(0, 0.5)
    this.timer = this.add.text(CANVAS_WIDTH - 60, middle, '', textStyle(800, 34, 'rgb(140, 255, 240)')).setOrigin(1, 0.5)

    this.captionBox = this.add.graphics()
    this.captionText = this.add.text(0, 0, '', textStyle(900, 58, NAVY_TEXT_COLOR)).setOrigin(0.5, 0.5)
    this.caption = this.add.container(CANVAS_WIDTH / 2, CAPTION_Y, [this.captionBox, this.captionText])
    // The game may start paused, before the first update.
    this.update()
  }

  private get text(): Dictionary {
    return this.link.options.text
  }

  update() {
    const state = this.link.state
    if (state.runId !== this.runId) {
      this.runId = state.runId
      this.banner?.destroy()
      this.banner = undefined
    }
    const text = this.text
    const { level, mode } = this.link.run

    let title = text.darioGame.botHeading
    if (mode === 'player') {
      const name = this.link.options.playerName.trim().toLocaleUpperCase(text.locale)
      title = name ? text.darioGame.namedPlayerHeading.replace('{name}', name) : text.darioGame.playerHeading
    }
    this.heading.setText(title)
    fitWidth(this.heading)
    this.levelName.setText(text.darioGame.levels[level])

    const paddedScore = String(state.score).padStart(5, '0')
    this.score.setText(`${text.darioGame.score} ${paddedScore}`)
    this.coinCount.setText(`× ${state.coinCount}`)
    this.timer.setText(seconds(state.endTime ?? state.runTime))

    this.updateCaption()
    this.updateBanner()
  }

  private currentCaption() {
    const text = this.text.darioGame
    const { level, mode } = this.link.run
    const phase = this.link.state.phase
    if (phase === 'lost') {
      return text.lostCaption
    }
    if (phase !== 'run') {
      return text.finishedCaption
    }

    // shortcut: the captions were timed for an older bot, so the bot keeps the level's first caption; time them to events if wanted.
    return mode === 'bot' ? text.captions[level][0] : text.playerCaption
  }

  private updateCaption() {
    this.caption.setVisible(this.link.options.showCaption)
    const caption = this.currentCaption()
    if (caption === this.captionText.text) {
      return
    }
    this.captionText.setText(caption)
    fitWidth(this.captionText)
    const halfWidth = Math.min(this.captionText.width, MAX_TEXT_WIDTH) / 2
    const left = -halfWidth - 36
    this.captionBox.clear()
    this.captionBox.fillStyle(CREAM)
    this.captionBox.fillRoundedRect(left, -70, -2 * left, 140, 40)
    this.captionBox.fillStyle(ORANGE)
    this.captionBox.fillRoundedRect(left, -40, 12, 80, 6)
    this.caption.setScale(0.8)
    this.tweens.add({ targets: this.caption, scale: 1, duration: 8 * MILLISECONDS_PER_STEP, ease: 'Back.easeOut' })
  }

  /** After the flag: a dark veil, a bouncing "completed" and a card with time, coins and enemies. */
  private updateBanner() {
    const state = this.link.state
    const isFinished = state.endTime !== undefined && state.phase !== 'lost'
    if (!isFinished || this.banner) {
      return
    }
    // The run clock stops at the flag, so the banner is timed by tween delays instead.
    this.banner = this.add.container(0, 0)
    const veil = this.add.rectangle(0, GAME_TOP, CANVAS_WIDTH, GAME_HEIGHT, NAVY, 0.43).setOrigin(0, 0)
    veil.setAlpha(0)
    const completed = this.add.text(CANVAS_WIDTH / 2, GAME_TOP + 330, this.text.darioGame.completed, {
      ...textStyle(900, 110, 'rgb(255, 214, 120)'),
      stroke: NAVY_TEXT_COLOR,
      strokeThickness: 20,
    })
    completed.setOrigin(0.5, 0.5)
    completed.setScale(0.1)
    completed.setAlpha(0)

    const card = this.createStatisticsCard()
    this.banner.add([veil, completed, card])

    const bannerDelay = 20 * MILLISECONDS_PER_STEP
    const growMilliseconds = 12 * MILLISECONDS_PER_STEP
    this.tweens.add({ targets: veil, alpha: 1, delay: bannerDelay, duration: growMilliseconds })
    this.tweens.add({ targets: completed, alpha: 1, scale: 1, delay: bannerDelay, duration: growMilliseconds, ease: 'Back.easeOut' })
    const cardDelay = 36 * MILLISECONDS_PER_STEP
    this.tweens.add({ targets: card, alpha: 1, y: 0, delay: cardDelay, duration: 10 * MILLISECONDS_PER_STEP })
  }

  private createStatisticsCard() {
    const state = this.link.state
    const text = this.text.darioGame
    const cardTop = GAME_TOP + 440
    const statistics = [
      [seconds(state.endTime ?? state.runTime), text.time],
      [String(state.coinCount), text.coins],
      [String(state.stompCount), text.enemies],
    ]
    const card = this.add.container(0, 30)
    const background = this.add.graphics()
    background.fillStyle(CREAM, 0.92)
    background.fillRoundedRect(140, cardTop, CANVAS_WIDTH - 280, 240, 36)
    card.add(background)
    for (const [i, [value, name]] of statistics.entries()) {
      const x = 140 + ((CANVAS_WIDTH - 280) * (i + 0.5)) / statistics.length
      const valueText = this.add.text(x, cardTop + 95, value, textStyle(900, 72, NAVY_TEXT_COLOR)).setOrigin(0.5, 0.5)
      const nameText = this.add.text(x, cardTop + 170, name, textStyle(700, 40, 'rgb(110, 90, 120)')).setOrigin(0.5, 0.5)
      card.add([valueText, nameText])
    }
    card.setAlpha(0)

    return card
  }
}
