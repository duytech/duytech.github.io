import { useId } from 'react'
import { useText } from '../i18n.ts'

const MAX_MONTHS = 600

interface TermFieldProps {
  value: string
  onChange: (months: string) => void
}

export function TermField({ value, onChange }: TermFieldProps) {
  const text = useText()
  const id = useId()

  // Keeps the term a whole number of months between 1 and MAX_MONTHS; an empty field stays empty.
  function changeMonths(typedMonths: string) {
    if (typedMonths === '') {
      onChange('')

      return
    }
    const typedNumber = Number(typedMonths) || 1
    const wholeMonths = Math.floor(typedNumber)
    const atLeastOneMonth = Math.max(1, wholeMonths)
    const allowedMonths = Math.min(MAX_MONTHS, atLeastOneMonth)
    onChange(String(allowedMonths))
  }

  return (
    <div className="field">
      <label htmlFor={id}>{text.termLabel}</label>
      <input
        id={id}
        type="number"
        min={1}
        max={MAX_MONTHS}
        step={1}
        value={value}
        onChange={(event) => changeMonths(event.target.value)}
      />
    </div>
  )
}
