import type { GameEventKind, Level } from './darioGame.ts'
import type { GameMode } from './darioLayout.ts'
import type { HeldActions } from './gameControls.ts'
import type { Dictionary } from '../i18n.ts'

export type RunPhase = 'run' | 'slide' | 'walk' | 'done' | 'lost'

/** What the world scene shows the heads-up scene. */
export interface RunState {
  /** Grows by one on every start, so the heads-up scene knows to reset. */
  runId: number
  phase: RunPhase
  score: number
  coinCount: number
  stompCount: number
  /** Milliseconds the run has been playing, paused time left out. */
  runTime: number
  /** Run time of the flag or of losing. */
  endTime?: number
}

export interface GameOptions {
  text: Dictionary
  showCaption: boolean
  playerName: string
  soundOn: boolean
  recording: boolean
  canRecord: boolean
  paused: boolean
  unlockedLevel: Level
  settingsOpen: boolean
}

/** One mutable object shared by the React page and both Phaser scenes. */
export interface DarioLink {
  run: { level: Level; mode: GameMode }
  options: GameOptions
  controls: { held: HeldActions; jumpTapped: boolean; fireTapped: boolean }
  callbacks: {
    onLevelFinished: (level: Level) => void
    onSound: (kind: GameEventKind) => void
    /** Called 30 times a second while the run plays; frame counts from 0 at the start. */
    onMusicStep: (frame: number) => void
    onRunOver: () => void
    onToggleMode: () => void
    onChooseLevel: (level: Level) => void
    onTogglePause: () => void
    onStartRecording: () => void
    onToggleSound: () => void
    onOpenSettings: () => void
    onCloseSettings: () => void
    onPlayerNameChange: (name: string) => void
    onShowCaptionChange: (show: boolean) => void
  }
  state: RunState
}

export function createLink(text: Dictionary): DarioLink {
  const doNothing = () => {}

  return {
    run: { level: 1, mode: 'bot' },
    options: {
      text,
      showCaption: false,
      playerName: '',
      soundOn: false,
      recording: false,
      canRecord: false,
      paused: false,
      unlockedLevel: 1,
      settingsOpen: false,
    },
    controls: { held: { left: false, right: false, jump: false, fire: false }, jumpTapped: false, fireTapped: false },
    callbacks: {
      onLevelFinished: doNothing,
      onSound: doNothing,
      onMusicStep: doNothing,
      onRunOver: doNothing,
      onToggleMode: doNothing,
      onChooseLevel: doNothing,
      onTogglePause: doNothing,
      onStartRecording: doNothing,
      onToggleSound: doNothing,
      onOpenSettings: doNothing,
      onCloseSettings: doNothing,
      onPlayerNameChange: doNothing,
      onShowCaptionChange: doNothing,
    },
    state: { runId: 0, phase: 'run', score: 0, coinCount: 0, stompCount: 0, runTime: 0 },
  }
}
