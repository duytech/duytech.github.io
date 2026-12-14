import type { GameEvent, Level } from '../darioGame/darioGame.ts'
import type { GameMode } from '../darioGame/darioGameRenderer.ts'
import type { HeldActions } from '../darioGame/gameControls.ts'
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

/** One mutable object shared by the React page and both Phaser scenes. */
export interface DarioLink {
  run: { level: Level; mode: GameMode }
  options: { text: Dictionary; showCaption: boolean; playerName: string }
  controls: { held: HeldActions; jumpTapped: boolean; fireTapped: boolean }
  callbacks: {
    onLevelFinished: (level: Level) => void
    onSound: (kind: GameEvent['kind']) => void
    /** Called 30 times a second while the run plays; frame counts from 0 at the start. */
    onMusicStep: (frame: number) => void
    onRunOver: () => void
  }
  state: RunState
}

export function createLink(text: Dictionary): DarioLink {
  const doNothing = () => {}
  return {
    run: { level: 1, mode: 'bot' },
    options: { text, showCaption: false, playerName: '' },
    controls: { held: { left: false, right: false, jump: false, fire: false }, jumpTapped: false, fireTapped: false },
    callbacks: { onLevelFinished: doNothing, onSound: doNothing, onMusicStep: doNothing, onRunOver: doNothing },
    state: { runId: 0, phase: 'run', score: 0, coinCount: 0, stompCount: 0, runTime: 0 },
  }
}
