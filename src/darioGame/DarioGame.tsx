import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { createGame, FRAMES_PER_SECOND, isRunOver, stepGame, type Level } from './darioGame.ts'
import { createGameAudio, type GameAudio } from './darioGameAudio.ts'
import { CANVAS_HEIGHT, CANVAS_WIDTH, drawGame, type GameMode } from './darioGameRenderer.ts'
import { readStorage, writeStorage } from '../browserStorage.ts'
import { useText } from '../i18n.ts'
import { GameSettings } from './GameSettings.tsx'
import { LevelButtons } from './LevelButtons.tsx'

type Action = 'left' | 'right' | 'jump' | 'fire'
type Message = 'recordingCancelled' | 'recordingFailed'

const STEP_MILLISECONDS = 1000 / FRAMES_PER_SECOND
const MAX_STEPS_PER_DRAW = 5
// X accepts videos up to 140 seconds.
const MAX_CLIP_FRAMES = 140 * FRAMES_PER_SECOND
const CLIP_BITS_PER_SECOND = 8_000_000

// X needs MP4 with H.264 and AAC; the rest are fallbacks for browsers that cannot write it.
const X_CLIP_TYPES = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E028,mp4a.40.2']
const OTHER_CLIP_TYPES = ['video/webm;codecs=vp9,opus', 'video/webm', 'video/mp4']

const KEY_ACTIONS: Record<string, Action> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'jump',
  KeyW: 'jump',
  KeyX: 'fire',
  KeyJ: 'fire',
  Space: 'jump',
}

const TOUCH_BUTTONS: [Action, string][] = [
  ['left', '◀'],
  ['right', '▶'],
  ['jump', '▲'],
  ['fire', '●'],
]

const SHOW_CAPTION_KEY = 'dario-game-show-caption'
const UNLOCKED_LEVEL_KEY = 'dario-game-unlocked-level'
const PLAYER_NAME_KEY = 'dario-game-player-name'

function storedUnlockedLevel(): Level {
  const stored = Number(readStorage(UNLOCKED_LEVEL_KEY))
  return stored === 2 || stored === 3 ? stored : 1
}

const canRecord = typeof MediaRecorder !== 'undefined' && 'captureStream' in HTMLCanvasElement.prototype

export function DarioGame() {
  const text = useText()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [level, setLevel] = useState<Level>(1)
  const [unlockedLevel, setUnlockedLevel] = useState(storedUnlockedLevel)
  const gameRef = useRef(createGame(level))
  const heldRef = useRef({ left: false, right: false, jump: false, fire: false })
  // Remembers a tap shorter than one step, which would be missed otherwise.
  const jumpTappedRef = useRef(false)
  const fireTappedRef = useRef(false)
  const audioRef = useRef<GameAudio | null>(null)
  const recordingRef = useRef<{ recorder: MediaRecorder; discarded: boolean } | null>(null)

  const [mode, setMode] = useState<GameMode>('bot')
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [soundOn, setSoundOn] = useState(false)
  const [showCaption, setShowCaption] = useState(() => readStorage(SHOW_CAPTION_KEY) === 'true')
  const [playerName, setPlayerName] = useState(() => readStorage(PLAYER_NAME_KEY) ?? '')
  const [recording, setRecording] = useState(false)
  const [clip, setClip] = useState<{ url: string; fileName: string; worksOnX: boolean } | null>(null)
  const [message, setMessage] = useState<Message | null>(null)

  useEffect(() => {
    const context = canvasRef.current!.getContext('2d')!
    const draw = () => drawGame(context, gameRef.current, text, mode, { showCaption, playerName })
    draw()
    if (paused) {
      return
    }

    function advance() {
      const clipIsFull = recordingRef.current && gameRef.current.frame >= MAX_CLIP_FRAMES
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
  }, [level, mode, paused, playerName, showCaption, text])

  useEffect(() => writeStorage(UNLOCKED_LEVEL_KEY, String(unlockedLevel)), [unlockedLevel])
  useEffect(() => writeStorage(SHOW_CAPTION_KEY, String(showCaption)), [showCaption])
  useEffect(() => writeStorage(PLAYER_NAME_KEY, playerName), [playerName])

  // The browser stops drawing hidden tabs, which would leave a frozen part in the clip.
  useEffect(() => {
    function handleVisibilityChange() {
      if (!document.hidden || !recordingRef.current) {
        return
      }
      stopRecording(true)
      setMessage('recordingCancelled')
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [])

  useEffect(
    () => () => {
      stopRecording(true)
      void audioRef.current?.close()
      audioRef.current = null
    },
    [],
  )

  useEffect(
    () => () => {
      if (clip) {
        URL.revokeObjectURL(clip.url)
      }
    },
    [clip],
  )

  function stopRecording(discard = false) {
    const current = recordingRef.current
    if (!current) {
      return
    }
    recordingRef.current = null
    current.discarded = discard
    if (current.recorder.state !== 'inactive') {
      current.recorder.stop()
    }
    setRecording(false)
  }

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
    setClip(null)
    setMessage(null)
    focusGame()
    // X shows the first frame as the preview picture, so it must not be the end of the previous run.
    drawGame(canvas.getContext('2d')!, gameRef.current, text, mode, { showCaption, playerName })

    const videoTracks = canvas.captureStream(FRAMES_PER_SECOND).getVideoTracks()
    try {
      const stream = new MediaStream([...videoTracks, ...getAudio().recordingStream.getAudioTracks()])
      const mimeType = [...X_CLIP_TYPES, ...OTHER_CLIP_TYPES].find((type) => MediaRecorder.isTypeSupported(type))
      const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: CLIP_BITS_PER_SECOND })
      const current = { recorder, discarded: false }
      const chunks: Blob[] = []
      recorder.ondataavailable = (event) => chunks.push(event.data)
      recorder.onerror = () => {
        stopRecording(true)
        current.discarded = true
        setMessage('recordingFailed')
      }
      recorder.onstop = () => {
        for (const track of videoTracks) {
          track.stop()
        }
        if (current.discarded) {
          return
        }
        const blob = new Blob(chunks, { type: recorder.mimeType })
        const extension = recorder.mimeType.startsWith('video/mp4') ? 'mp4' : 'webm'
        const worksOnX = mimeType !== undefined && X_CLIP_TYPES.includes(mimeType)
        setClip({ url: URL.createObjectURL(blob), fileName: `dario-game.${extension}`, worksOnX })
      }
      recorder.start()
      recordingRef.current = current
      setRecording(true)
    } catch {
      for (const track of videoTracks) {
        track.stop()
      }
      setMessage('recordingFailed')
    }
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
    const action = KEY_ACTIONS[event.code]
    if (mode !== 'player' || !action || event.ctrlKey || event.metaKey || event.altKey) {
      return
    }
    event.preventDefault()
    if (!event.repeat) {
      press(action, down)
    }
  }

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>, action: Action) {
    // Keeps keyboard focus on the canvas.
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    press(action, true)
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
          <div className="touch-buttons">
            {TOUCH_BUTTONS.map(([action, symbol]) => (
              <button
                key={action}
                type="button"
                aria-label={text.darioGame.actions[action]}
                onPointerDown={(event) => handlePointerDown(event, action)}
                onLostPointerCapture={() => press(action, false)}
                onContextMenu={(event) => event.preventDefault()}
              >
                {symbol}
              </button>
            ))}
          </div>
          <p className="hint">{text.darioGame.controlsHint}</p>
        </>
      )}

      <div aria-live="polite">
        {unlockedLevel < 3 && <p className="hint">{text.darioGame.levelLocked[(unlockedLevel + 1) as 2 | 3]}</p>}
        {!canRecord && <p className="hint">{text.darioGame.recordingUnsupported}</p>}
        {recording && <p className="hint">{text.darioGame.recordingHint}</p>}
        {message && <p className="hint">{text.darioGame[message]}</p>}
        {clip && (
          <p>
            <a href={clip.url} download={clip.fileName}>
              {text.darioGame.download}
            </a>
            {!clip.worksOnX && <span className="hint"> {text.darioGame.notForX}</span>}
          </p>
        )}
      </div>
    </div>
  )
}
