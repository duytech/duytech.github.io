import { useText } from '../i18n.ts'

interface IncludeEndDayFieldProps {
  value: boolean
  onChange: (includeEndDay: boolean) => void
}

export function IncludeEndDayField({ value, onChange }: IncludeEndDayFieldProps) {
  const text = useText()

  return (
    <div className="field checkbox-field">
      <label>
        <input type="checkbox" checked={value} onChange={(event) => onChange(event.target.checked)} />
        {text.includeEndDayLabel}
      </label>
    </div>
  )
}
