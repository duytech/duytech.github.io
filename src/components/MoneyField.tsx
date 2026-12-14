import { useId } from 'react'
import { formatMoneyInput, parseMoney } from '../money.ts'

interface MoneyFieldProps {
  label: string
  hint?: string
  value: number | undefined
  onChange: (value: number | undefined) => void
  locale: string
}

export function MoneyField({ label, hint, value, onChange, locale }: MoneyFieldProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const valueText = formatMoneyInput(value, locale)

  function changeAmount(typedText: string) {
    const amount = parseMoney(typedText)
    onChange(amount)
  }

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={valueText}
        onChange={(event) => changeAmount(event.target.value)}
        aria-describedby={hint ? hintId : undefined}
      />
      {hint && (
        <small id={hintId} className="hint">
          {hint}
        </small>
      )}
    </div>
  )
}
