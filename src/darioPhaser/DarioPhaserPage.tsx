import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { readStorage, writeStorage } from '../browserStorage.ts'
import { MAX_CLIP_FRAMES, PLAYER_NAME_KEY, SHOW_CAPTION_KEY, storedUnlockedLevel } from '../darioGame/darioGameStorage.ts'
import type { Level } from '../darioGame/darioGame.ts'
import { createGameAudio, type GameAudio } from '../darioGame/darioGameAudio.ts'
import type { GameMode } from '../darioGame/darioGameRenderer.ts'
import { keyAction, type Action } from '../darioGame/gameControls.ts'
import { GameSettings } from '../darioGame/GameSettings.tsx'
import { LevelButtons } from '../darioGame/LevelButtons.tsx'
import { RecordingStatus } from '../darioGame/RecordingStatus.tsx'
import { TouchButtons } from '../darioGame/TouchButtons.tsx'
import { canRecord, useClipRecorder } from '../darioGame/useClipRecorder.ts'
import { useText } from '../i18n.ts'
import { createLink } from './darioPhaserLink.ts'
import type { DarioPhaserController } from './startDarioPhaser.ts'

// The physics differ from the Canvas version, so finishing a level there does not unlock it here.
const UNLOCKED_LEVEL_KEY = 'dario-phaser-unlocked-level'

export function DarioPhaserPage() {
  const text = useText()
  const hostRef = useRef<HTMLDivElement>(null)
  const linkRef = useRef(createLink(text))
  const controllerRef = useRef<DarioPhaserController | null>(null)
  const audioRef = useRef<GameAudio | null>(null)
  const { recording, clip, message, isRecording, startRecording: startClip, stopRecording } = useClipRecorder()

  const [ready, setReady] = useState(false)
  const [level, setLevel] = useState<Level>(1)
  const [unlockedLevel, setUnlockedLevel] = useState(() => storedUnlockedLevel(UNLOCKED_LEVEL_KEY))
  const [mode, setMode] = useState<GameMode>('bot')
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [soundOn, setSoundOn] = useState(false)
  const [showCaption, setShowCaption] = useState(() => readStorage(SHOW_CAPTION_KEY) === 'true')
  const [playerName, setPlayerName] = useState(() => readStorage(PLAYER_NAME_KEY) ?? '')

  useEffect(() => {
    let cancelled = false
    let controller: DarioPhaserController | undefined
    void import('./startDarioPhaser.ts').then(({ startDarioPhaser }) => {
      if (cancelled) {
        return
      }
      controller = startDarioPhaser(hostRef.current!, linkRef.current, (readyController) => {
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
    }
  })

  useEffect(() => {
    linkRef.current.options = { text, showCaption, playerName }
  }, [text, showCaption, playerName])

  useEffect(() => {
    controllerRef.current?.setPaused(paused)
  }, [paused, ready])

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

  return (
    <>
      <h1>{text.darioPhaserTitle}</h1>
      <p>{text.darioPhaserIntro}</p>
      <div className="dario-game">
        <div className="game-buttons">
          <button type="button" onClick={toggleMode} disabled={recording || !ready}>
            {mode === 'bot' ? text.darioGame.play : text.darioGame.watchBot}
          </button>
          <LevelButtons level={level} unlockedLevel={unlockedLevel} disabled={recording || !ready} onChoose={chooseLevel} />
          <button type="button" onClick={togglePause} disabled={recording || !ready}>
            {paused ? text.darioGame.resume : text.darioGame.pause}
          </button>
          <button type="button" onClick={toggleSound}>
            {soundOn ? text.darioGame.soundOff : text.darioGame.soundOn}
          </button>
          <button type="button" onClick={recording ? () => stopRecording() : startRecording} disabled={!canRecord || !ready}>
            {recording ? text.darioGame.stopRecording : text.darioGame.record}
          </button>
          <GameSettings
            showCaption={showCaption}
            onShowCaptionChange={setShowCaption}
            playerName={playerName}
            onPlayerNameChange={setPlayerName}
          />
        </div>

        <div
          ref={hostRef}
          className="phaser-host"
          onKeyDown={(event) => handleKey(event, true)}
          onKeyUp={(event) => handleKey(event, false)}
          onBlur={releaseControls}
        />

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
