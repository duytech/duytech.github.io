import { useId, useRef } from 'react'
import { useText } from '../i18n.ts'

interface GameSettingsProps {
  showCaption: boolean
  onShowCaptionChange: (show: boolean) => void
  playerName: string
  onPlayerNameChange: (name: string) => void
}

// Longer names would be squeezed too narrow in the heading of the game.
const MAX_NAME_LENGTH = 16

/** A Settings button and the modal dialog it opens; Escape or Close shuts it. */
export function GameSettings({ showCaption, onShowCaptionChange, playerName, onPlayerNameChange }: GameSettingsProps) {
  const text = useText()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const nameId = useId()

  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => dialogRef.current?.showModal()}>
        {text.darioGame.settings}
      </button>
      <dialog ref={dialogRef} className="game-settings" aria-labelledby={titleId}>
        <h2 id={titleId}>{text.darioGame.settings}</h2>
        <div className="field">
          <label htmlFor={nameId}>{text.darioGame.playerName}</label>
          <input
            id={nameId}
            type="text"
            autoComplete="nickname"
            maxLength={MAX_NAME_LENGTH}
            value={playerName}
            onChange={(event) => onPlayerNameChange(event.target.value)}
          />
        </div>
        <div className="checkbox-field">
          <label>
            <input type="checkbox" checked={showCaption} onChange={(event) => onShowCaptionChange(event.target.checked)} />
            {text.darioGame.showCaption}
          </label>
        </div>
        <form method="dialog">
          <button type="submit">{text.darioGame.close}</button>
        </form>
      </dialog>
    </>
  )
}
