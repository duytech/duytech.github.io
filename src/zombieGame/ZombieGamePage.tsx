import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { keyAction } from '../darioGame/gameControls.ts'
import { useText } from '../i18n.ts'
import { BRIDGE_HALF_WIDTH, CANVAS_WIDTH } from './perspective.ts'
import type { ZombieGameController } from './startZombieGame.ts'
import type { GamePhase } from './zombieGame.ts'
import type { ZombieLink } from './zombieGameLink.ts'

const KEY_DIRECTIONS = { left: -1, right: 1 }

export function ZombieGamePage() {
  const text = useText()
  const hostRef = useRef<HTMLDivElement>(null)
  const controllerRef = useRef<ZombieGameController | null>(null)
  const linkRef = useRef<ZombieLink>({ targetX: 0, keyDirection: 0, onRunOver: () => {} })
  const dragXRef = useRef(0)

  const [ready, setReady] = useState(false)
  const [phase, setPhase] = useState<GamePhase | 'waiting'>('waiting')
  const [paused, setPaused] = useState(false)
  const playing = phase === 'playing'

  useEffect(() => {
    let cancelled = false
    let controller: ZombieGameController | undefined
    linkRef.current.onRunOver = setPhase
    void import('./startZombieGame.ts').then(({ startZombieGame }) => {
      if (cancelled) {
        return
      }
      controller = startZombieGame(hostRef.current!, linkRef.current, (readyController) => {
        controllerRef.current = readyController
        setReady(true)
      })
    })

    return () => {
      cancelled = true
      controller?.destroy()
      controllerRef.current = null
    }
  }, [])

  useEffect(() => {
    const canvas = controllerRef.current?.canvas
    if (!canvas) {
      return
    }
    canvas.setAttribute('role', 'img')
    canvas.setAttribute('aria-label', text.zombieGame.canvasLabel)
    canvas.setAttribute('tabindex', '0')
  }, [ready, text])

  useEffect(() => {
    if (playing) {
      controllerRef.current?.setPaused(paused)
    }
  }, [playing, paused])

  useEffect(() => {
    function pauseWhenHidden() {
      if (document.hidden) {
        setPaused(true)
      }
    }
    document.addEventListener('visibilitychange', pauseWhenHidden)

    return () => document.removeEventListener('visibilitychange', pauseWhenHidden)
  }, [])

  /** Keys only work while the canvas has focus. */
  function focusGame() {
    controllerRef.current?.canvas.focus()
  }

  function startRun() {
    controllerRef.current?.startRun()
    setPaused(false)
    setPhase('playing')
    focusGame()
  }

  function togglePause() {
    setPaused(!paused)
    focusGame()
  }

  function handleKey(event: KeyboardEvent, down: boolean) {
    const action = keyAction(event)
    if (action !== 'left' && action !== 'right') {
      return
    }
    event.preventDefault()
    const link = linkRef.current
    const direction = KEY_DIRECTIONS[action]
    if (down) {
      link.keyDirection = direction
    } else if (link.keyDirection === direction) {
      link.keyDirection = 0
    }
  }

  function releaseKeys() {
    linkRef.current.keyDirection = 0
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    dragXRef.current = event.clientX
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  /** The squad moves as far as the finger does, wherever the drag starts. */
  function drag(event: PointerEvent<HTMLDivElement>) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
      return
    }
    const draggedPixels = event.clientX - dragXRef.current
    dragXRef.current = event.clientX
    if (!playing || paused) {
      return
    }
    const canvasPixels = (draggedPixels / event.currentTarget.clientWidth) * CANVAS_WIDTH
    const targetX = linkRef.current.targetX + canvasPixels / BRIDGE_HALF_WIDTH
    linkRef.current.targetX = Math.min(Math.max(targetX, -1), 1)
  }

  const isRunOver = phase === 'won' || phase === 'lost'

  return (
    <>
      <h1>{text.zombieGameTitle}</h1>
      <p>{text.zombieGameIntro}</p>
      <div className="game-page">
        <div className="game-frame">
          <div
            ref={hostRef}
            className="phaser-host drag-area"
            onKeyDown={(event) => handleKey(event, true)}
            onKeyUp={(event) => handleKey(event, false)}
            onBlur={releaseKeys}
            onPointerDown={startDrag}
            onPointerMove={drag}
          />
          {!playing && (
            <div className="game-overlay">
              <p role="status">{isRunOver && text.zombieGame[phase]}</p>
              <button type="button" onClick={startRun} disabled={!ready}>
                {isRunOver ? text.zombieGame.playAgain : text.zombieGame.start}
              </button>
            </div>
          )}
        </div>
        <button type="button" onClick={togglePause} disabled={!playing}>
          {paused ? text.zombieGame.resume : text.zombieGame.pause}
        </button>
        <p className="hint">{text.zombieGame.controlsHint}</p>
      </div>
    </>
  )
}
