import { useId, type ReactNode } from 'react'

interface DateFieldProps {
  label: string
  /** YYYY-MM-DD, or empty while the field is cleared. */
  value: string
  onChange: (date: string) => void
  /** Shown under the input, e.g. holiday shortcut buttons. */
  children?: ReactNode
}

export function DateField({ label, value, onChange, children }: DateFieldProps) {
  const id = useId()

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} type="date" value={value} onChange={(event) => onChange(event.target.value)} />
      {children}
    </div>
  )
}
