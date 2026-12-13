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
        onChange={(event) =>
          onChange(Math.min(MAX_DEPENDENTS, Math.max(0, Math.floor(Number(event.target.value) || 0))))
        }
      />
    </div>
  )
}
