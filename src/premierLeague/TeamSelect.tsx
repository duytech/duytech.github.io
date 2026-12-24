import { useId } from 'react'
import { useText } from '../i18n.ts'

interface TeamSelectProps {
  teams: string[]
  /** Undefined for all teams. */
  value: string | undefined
  onChange: (team: string | undefined) => void
}

export function TeamSelect({ teams, value, onChange }: TeamSelectProps) {
  const text = useText()
  const id = useId()

  return (
    <div className="field">
      <label htmlFor={id}>{text.premierLeague.team}</label>
      <select id={id} value={value ?? ''} onChange={(event) => onChange(event.target.value || undefined)}>
        <option value="">{text.premierLeague.allTeams}</option>
        {teams.map((team) => (
          <option key={team} value={team}>
            {team}
          </option>
        ))}
      </select>
    </div>
  )
}
