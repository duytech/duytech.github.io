import { useId } from 'react'
import { useText } from '../i18n.ts'

const MAX_DEPENDENTS = 20

interface DependentsFieldProps {
  value: number
  onChange: (dependents: number) => void
}

export function DependentsField({ value, onChange }: DependentsFieldProps) {
  const text = useText()
  const id = useId()

  // Keeps the count a whole number between 0 and MAX_DEPENDENTS.
  function changeDependents(typedDependents: string) {
    const typedNumber = Number(typedDependents) || 0
    const wholeDependents = Math.floor(typedNumber)
    const atLeastZero = Math.max(0, wholeDependents)
    const allowedDependents = Math.min(MAX_DEPENDENTS, atLeastZero)
    onChange(allowedDependents)
  }

  return (
    <div className="field">
      <label htmlFor={id}>{text.dependentsLabel}</label>
      <input
        id={id}
        type="number"
        min={0}
        max={MAX_DEPENDENTS}
        step={1}
        value={value}
        onChange={(event) => changeDependents(event.target.value)}
      />
    </div>
  )
}
