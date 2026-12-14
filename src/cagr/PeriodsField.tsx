import { useId } from 'react'
import { useText } from '../i18n.ts'

interface PeriodsFieldProps {
  value: string
  onChange: (periods: string) => void
}

export function PeriodsField({ value, onChange }: PeriodsFieldProps) {
  const text = useText()
  const id = useId()
  const hintId = `${id}-hint`

  return (
    <div className="field">
      <label htmlFor={id}>{text.periodsLabel}</label>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min={0.1}
        step="any"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-describedby={hintId}
      />
      <small id={hintId} className="hint">
        {text.periodsHint}
      </small>
    </div>
  )
}
