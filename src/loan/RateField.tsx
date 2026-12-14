import { useId } from 'react'
import { useText } from '../i18n.ts'

interface RateFieldProps {
  value: string
  onChange: (rate: string) => void
}

export function RateField({ value, onChange }: RateFieldProps) {
  const text = useText()
  const id = useId()

  return (
    <div className="field">
      <label htmlFor={id}>{text.rateLabel}</label>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min={0}
        max={100}
        step={0.01}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  )
}
