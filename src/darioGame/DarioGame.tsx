import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { createGame, FRAMES_PER_SECOND, isRunOver, stepGame, type Level } from './darioGame.ts'
import { createGameAudio, type GameAudio } from './darioGameAudio.ts'
import { CANVAS_HEIGHT, CANVAS_WIDTH, drawGame, type GameMode } from './darioGameRenderer.ts'
import { readStorage, writeStorage } from '../browserStorage.ts'
import { MAX_CLIP_FRAMES, PLAYER_NAME_KEY, SHOW_CAPTION_KEY, storedUnlockedLevel, UNLOCKED_LEVEL_KEY } from './darioGameStorage.ts'
import { useText } from '../i18n.ts'
import { GameSettings } from './GameSettings.tsx'
import { LevelButtons } from './LevelButtons.tsx'
import { keyAction, type Action } from './gameControls.ts'
import { RecordingStatus } from './RecordingStatus.tsx'
import { TouchButtons } from './TouchButtons.tsx'
import { canRecord, useClipRecorder } from './useClipRecorder.ts'

const STEP_MILLISECONDS = 1000 / FRAMES_PER_SECOND
const MAX_STEPS_PER_DRAW = 5

export function DarioGame() {
  const text = useText()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [level, setLevel] = useState<Level>(1)
  const [unlockedLevel, setUnlockedLevel] = useState(() => storedUnlockedLevel(UNLOCKED_LEVEL_KEY))
  const gameRef = useRef(createGame(level))
  const heldRef = useRef({ left: false, right: false, jump: false, fire: false })
  // Remembers a tap shorter than one step, which would be missed otherwise.
  const jumpTappedRef = useRef(false)
  const fireTappedRef = useRef(false)
  const audioRef = useRef<GameAudio | null>(null)
  const { recording, clip, message, isRecording, startRecording: startClip, stopRecording } = useClipRecorder()

  const [mode, setMode] = useState<GameMode>('bot')
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [soundOn, setSoundOn] = useState(false)
  const [showCaption, setShowCaption] = useState(() => readStorage(SHOW_CAPTION_KEY) === 'true')
  const [playerName, setPlayerName] = useState(() => readStorage(PLAYER_NAME_KEY) ?? '')

  useEffect(() => {
    const context = canvasRef.current!.getContext('2d')!
    const draw = () => drawGame(context, gameRef.current, text, mode, { showCaption, playerName })
    draw()
    if (paused) {
      return
    }

    function advance() {
      const clipIsFull = isRecording() && gameRef.current.frame >= MAX_CLIP_FRAMES
      if (clipIsFull || isRunOver(gameRef.current)) {
        stopRecording()
        gameRef.current = createGame(level)
      }
      const game = gameRef.current
      const held = heldRef.current
      stepGame(
        game,
        mode === 'bot' ? 'bot' : { ...held, jump: held.jump || jumpTappedRef.current, fire: held.fire || fireTappedRef.current },
      )
      // Finishing a level, by the visitor or the bot, unlocks the next one.
      if (game.level < 3 && game.phase === 'slide') {
        setUnlockedLevel((current) => Math.max(current, game.level + 1) as Level)
      }
      jumpTappedRef.current = false
      fireTappedRef.current = false
      audioRef.current?.playStep(game)
    }

    let previousTime: number | undefined
    let waitingTime = 0
    let request = requestAnimationFrame(function tick(now) {
      waitingTime = Math.min(waitingTime + now - (previousTime ?? now), MAX_STEPS_PER_DRAW * STEP_MILLISECONDS)
      previousTime = now
      if (waitingTime >= STEP_MILLISECONDS) {
        while (waitingTime >= STEP_MILLISECONDS) {
          waitingTime -= STEP_MILLISECONDS
          advance()
        }
        draw()
      }
      request = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(request)
  }, [isRecording, level, mode, paused, playerName, showCaption, stopRecording, text])

  useEffect(() => writeStorage(UNLOCKED_LEVEL_KEY, String(unlockedLevel)), [unlockedLevel])
  useEffect(() => writeStorage(SHOW_CAPTION_KEY, String(showCaption)), [showCaption])
  useEffect(() => writeStorage(PLAYER_NAME_KEY, playerName), [playerName])

  useEffect(
    () => () => {
      void audioRef.current?.close()
      audioRef.current = null
    },
    [],
  )

  function getAudio() {
    audioRef.current ??= createGameAudio()
    void audioRef.current.resume()
    return audioRef.current
  }

  function restart(nextLevel = level) {
    gameRef.current = createGame(nextLevel)
    releaseControls()
    setPaused(false)
  }

  function releaseControls() {
    heldRef.current = { left: false, right: false, jump: false, fire: false }
    jumpTappedRef.current = false
    fireTappedRef.current = false
  }

  /** Keys only work while the canvas has focus, so Space never presses a button or scrolls the page. */
  function focusGame(nextMode = mode) {
    if (nextMode === 'player') {
      canvasRef.current?.focus()
    }
  }

  function toggleMode() {
    const nextMode = mode === 'bot' ? 'player' : 'bot'
    setMode(nextMode)
    restart()
    focusGame(nextMode)
  }

  function chooseLevel(nextLevel: Level) {
    setLevel(nextLevel)
    restart(nextLevel)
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
    const canvas = canvasRef.current!
    restart()
    focusGame()
    // X shows the first frame as the preview picture, so it must not be the end of the previous run.
    drawGame(canvas.getContext('2d')!, gameRef.current, text, mode, { showCaption, playerName })
    startClip(canvas, getAudio().recordingStream)
  }

  function press(action: Action, down: boolean) {
    heldRef.current[action] = down
    if (action === 'jump' && down) {
      jumpTappedRef.current = true
    }
    if (action === 'fire' && down) {
      fireTappedRef.current = true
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
    <div className="dario-game">
      <div className="game-buttons">
        <button type="button" onClick={toggleMode} disabled={recording}>
          {mode === 'bot' ? text.darioGame.play : text.darioGame.watchBot}
        </button>
        <LevelButtons level={level} unlockedLevel={unlockedLevel} disabled={recording} onChoose={chooseLevel} />
        <button type="button" onClick={togglePause} disabled={recording}>
          {paused ? text.darioGame.resume : text.darioGame.pause}
        </button>
        <button type="button" onClick={toggleSound}>
          {soundOn ? text.darioGame.soundOff : text.darioGame.soundOn}
        </button>
        <button type="button" onClick={recording ? () => stopRecording() : startRecording} disabled={!canRecord}>
          {recording ? text.darioGame.stopRecording : text.darioGame.record}
        </button>
        <GameSettings
          showCaption={showCaption}
          onShowCaptionChange={setShowCaption}
          playerName={playerName}
          onPlayerNameChange={setPlayerName}
        />
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        role="img"
        aria-label={text.darioGame.canvasLabel}
        tabIndex={mode === 'player' ? 0 : -1}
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
  )
}
