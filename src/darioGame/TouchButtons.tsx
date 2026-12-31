import type { PointerEvent } from 'react'
import { useText } from '../i18n.ts'
import type { Action } from './gameControls.ts'
import './TouchButtons.css'

const TOUCH_BUTTONS: [Action, string][] = [
  ['left', '◀'],
  ['right', '▶'],
  ['jump', '▲'],
  ['fire', '●'],
]

interface TouchButtonsProps {
  onPress: (action: Action, down: boolean) => void
}

/** On-screen buttons for phones, held down like keys. */
export function TouchButtons({ onPress }: TouchButtonsProps) {
  const text = useText()

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>, action: Action) {
    // Keeps keyboard focus on the canvas.
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    onPress(action, true)
  }

  return (
    <div className="touch-buttons">
      {TOUCH_BUTTONS.map(([action, symbol]) => (
        <button
          key={action}
          type="button"
          aria-label={text.darioGame.actions[action]}
          onPointerDown={(event) => handlePointerDown(event, action)}
          onLostPointerCapture={() => onPress(action, false)}
          onContextMenu={(event) => event.preventDefault()}
        >
          {symbol}
        </button>
      ))}
    </div>
  )
}
