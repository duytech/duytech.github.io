import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { readStorage, writeStorage } from '../browserStorage.ts'
import { MAX_CLIP_FRAMES, PLAYER_NAME_KEY, SHOW_CAPTION_KEY, storedUnlockedLevel } from './darioGameStorage.ts'
import type { Level } from './darioGame.ts'
import { createGameAudio, type GameAudio } from './darioGameAudio.ts'
import type { GameMode } from './darioLayout.ts'
import { keyAction, type Action } from './gameControls.ts'
import { LevelButtons } from './LevelButtons.tsx'
import { RecordingStatus } from './RecordingStatus.tsx'
import { TouchButtons } from './TouchButtons.tsx'
import { canRecord, useClipRecorder } from './useClipRecorder.ts'
import { useText } from '../i18n.ts'
import { createLink } from './darioGameLink.ts'
import type { DarioGameController } from './startDarioGame.ts'
import './DarioGamePage.css'

const UNLOCKED_LEVEL_KEY = 'dario-game-unlocked-level'

export function DarioGamePage() {
  const text = useText()
  const hostRef = useRef<HTMLDivElement>(null)
  const linkRef = useRef(createLink(text))
  const controllerRef = useRef<DarioGameController | null>(null)
  const audioRef = useRef<GameAudio | null>(null)
  const { recording, clip, message, isRecording, startRecording: startClip, stopRecording } = useClipRecorder()

  const [ready, setReady] = useState(false)
  const [level, setLevel] = useState<Level>(1)
  const [unlockedLevel, setUnlockedLevel] = useState(() => storedUnlockedLevel(UNLOCKED_LEVEL_KEY))
  const [mode, setMode] = useState<GameMode>('bot')
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [soundOn, setSoundOn] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [showCaption, setShowCaption] = useState(() => readStorage(SHOW_CAPTION_KEY) === 'true')
  const [playerName, setPlayerName] = useState(() => readStorage(PLAYER_NAME_KEY) ?? '')

  useEffect(() => {
    let cancelled = false
    let controller: DarioGameController | undefined
    void import('./startDarioGame.ts').then(({ startDarioGame }) => {
      if (cancelled) {
        return
      }
      controller = startDarioGame(hostRef.current!, linkRef.current, (readyController) => {
        controllerRef.current = readyController
        setReady(true)
      })
    })

    return () => {
      cancelled = true
      controller?.destroy()
      controllerRef.current = null
      void audioRef.current?.close()
      audioRef.current = null
    }
  }, [])

  // The scenes call back from outside React, so they always get the latest functions.
  useEffect(() => {
    linkRef.current.callbacks = {
      onLevelFinished(finishedLevel) {
        // Finishing a level, by the visitor or the bot, unlocks the next one.
        if (finishedLevel < 3) {
          setUnlockedLevel((current) => Math.max(current, finishedLevel + 1) as Level)
        }
      },
      onSound: (kind) => audioRef.current?.playEffect(kind),
      onMusicStep(frame) {
        audioRef.current?.playMusic(frame)
        if (isRecording() && frame >= MAX_CLIP_FRAMES) {
          stopRecording()
          controllerRef.current?.restart()
        }
      },
      onRunOver: () => stopRecording(),
      onToggleMode: toggleMode,
      onChooseLevel: chooseLevel,
      onTogglePause: togglePause,
      onStartRecording: startRecording,
      onToggleSound: toggleSound,
      onOpenSettings: () => setSettingsOpen(true),
      onCloseSettings: closeSettings,
      onPlayerNameChange: (name) => setPlayerName(name),
      onShowCaptionChange: (show) => setShowCaption(show),
    }
  })

  useEffect(() => {
    linkRef.current.options = {
      text,
      showCaption,
      playerName,
      soundOn,
      recording,
      canRecord,
      paused,
      unlockedLevel,
      settingsOpen,
    }
  }, [text, showCaption, playerName, soundOn, recording, paused, unlockedLevel, settingsOpen])

  useEffect(() => {
    const canvas = controllerRef.current?.canvas
    if (!canvas) {
      return
    }
    canvas.setAttribute('role', 'img')
    canvas.setAttribute('aria-label', text.darioGame.canvasLabel)
    canvas.setAttribute('tabindex', mode === 'player' ? '0' : '-1')
  }, [ready, mode, text])

  useEffect(() => writeStorage(UNLOCKED_LEVEL_KEY, String(unlockedLevel)), [unlockedLevel])
  useEffect(() => writeStorage(SHOW_CAPTION_KEY, String(showCaption)), [showCaption])
  useEffect(() => writeStorage(PLAYER_NAME_KEY, playerName), [playerName])

  function getAudio() {
    audioRef.current ??= createGameAudio()
    void audioRef.current.resume()

    return audioRef.current
  }

  function releaseControls() {
    const controls = linkRef.current.controls
    controls.held = { left: false, right: false, jump: false, fire: false }
    controls.jumpTapped = false
    controls.fireTapped = false
  }

  function restart(nextLevel: Level, nextMode: GameMode) {
    linkRef.current.run = { level: nextLevel, mode: nextMode }
    releaseControls()
    controllerRef.current?.restart()
    setPaused(false)
  }

  /** Keys only work while the canvas has focus, so Space never presses a button or scrolls the page. */
  function focusGame(nextMode = mode) {
    const canvas = controllerRef.current?.canvas
    if (nextMode !== 'player' || !canvas) {
      return
    }
    // The tab index effect runs after this render, so set it now to focus at once.
    canvas.setAttribute('tabindex', '0')
    canvas.focus()
  }

  function toggleMode() {
    const nextMode = mode === 'bot' ? 'player' : 'bot'
    setMode(nextMode)
    restart(level, nextMode)
    focusGame(nextMode)
  }

  function chooseLevel(nextLevel: Level) {
    setLevel(nextLevel)
    restart(nextLevel, mode)
    focusGame()
  }

  function toggleSound() {
    getAudio().setSpeakerOn(!soundOn)
    setSoundOn(!soundOn)
    focusGame()
  }

  function closeSettings() {
    setSettingsOpen(false)
    releaseControls()
  }

  function togglePause() {
    setPaused(!paused)
    focusGame()
  }

  function startRecording() {
    const canvas = controllerRef.current?.canvas
    if (!canvas) {
      return
    }
    restart(level, mode)
    focusGame()
    startClip(canvas, getAudio().recordingStream)
  }

  function press(action: Action, down: boolean) {
    const controls = linkRef.current.controls
    controls.held[action] = down
    // Remembers a tap shorter than one frame, which would be missed otherwise.
    if (action === 'jump' && down) {
      controls.jumpTapped = true
    }
    if (action === 'fire' && down) {
      controls.fireTapped = true
    }
  }

  function handleKey(event: KeyboardEvent, down: boolean) {
    const action = keyAction(event)
    if (mode !== 'player' || !action) {
      return
    }
    event.preventDefault()
    if (!event.repeat) {
      press(action, down)
    }
  }

  const buttonsDisabled = recording || !ready || settingsOpen

  return (
    <>
      <h1>{text.darioGameTitle}</h1>
      <p>{text.darioGameIntro}</p>
      <div className="game-page">
        <div className="game-frame">
          {/* Keyboards and screen readers cannot reach the buttons drawn in the canvas, so these stand in for them. */}
          <div className="game-buttons">
            <button type="button" onClick={toggleMode} disabled={buttonsDisabled}>
              {mode === 'bot' ? text.darioGame.play : text.darioGame.watchBot}
            </button>
            <LevelButtons level={level} unlockedLevel={unlockedLevel} disabled={buttonsDisabled} onChoose={chooseLevel} />
            <button type="button" onClick={togglePause} disabled={buttonsDisabled}>
              {paused ? text.darioGame.resume : text.darioGame.pause}
            </button>
            {/* Stopping has no drawn button, because the clip would show it. */}
            <button
              type="button"
              className={recording ? 'stop-recording' : undefined}
              onClick={recording ? () => stopRecording() : startRecording}
              disabled={!canRecord || !ready || settingsOpen}
            >
              {recording ? text.darioGame.stopRecording : text.darioGame.record}
            </button>
            <button type="button" onClick={toggleSound} disabled={buttonsDisabled}>
              {soundOn ? text.darioGame.soundOff : text.darioGame.soundOn}
            </button>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => setSettingsOpen(true)}
              disabled={recording || !ready}
            >
              {text.darioGame.settings}
            </button>
          </div>
          <div
            ref={hostRef}
            className="phaser-host"
            onKeyDown={(event) => handleKey(event, true)}
            onKeyUp={(event) => handleKey(event, false)}
            onBlur={releaseControls}
          />
        </div>

        {mode === 'player' && (
          <>
            <TouchButtons onPress={press} />
            <p className="hint">{text.darioGame.controlsHint}</p>
          </>
        )}

        <div aria-live="polite">
          {unlockedLevel < 3 && <p className="hint">{text.darioGame.levelLocked[(unlockedLevel + 1) as 2 | 3]}</p>}
          <RecordingStatus recording={recording} message={message} clip={clip} />
        </div>
      </div>
    </>
  )
}
