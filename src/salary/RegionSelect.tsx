import { useId } from 'react'
import { useText } from '../i18n.ts'
import type { Region } from './salary.ts'

const REGIONS: Region[] = [1, 2, 3, 4]

interface RegionSelectProps {
  value: Region
  onChange: (region: Region) => void
}

export function RegionSelect({ value, onChange }: RegionSelectProps) {
  const text = useText()
  const id = useId()

  function changeRegion(selectedValue: string) {
    const region = Number(selectedValue) as Region
    onChange(region)
  }

  return (
    <div className="field">
      <label htmlFor={id}>{text.regionLabel}</label>
      <select id={id} value={value} onChange={(event) => changeRegion(event.target.value)}>
        {REGIONS.map((region) => (
          <option key={region} value={region}>
            {text.regionNames[region - 1]}
          </option>
        ))}
      </select>
    </div>
  )
}
