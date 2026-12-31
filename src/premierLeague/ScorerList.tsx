import { useText } from '../i18n.ts'
import type { Scorer } from './matches.ts'
import './ScorerList.css'

interface ScorerListProps {
  /** Undefined when the scorers are not known. */
  scorers: Scorer[] | undefined
}

export function ScorerList({ scorers }: ScorerListProps) {
  const text = useText()
  if (!scorers || scorers.length === 0) {
    return null
  }

  return (
    <ul className="scorer-list">
      {scorers.map(({ player, goals, isOwnGoal }) => (
        <li key={`${player} ${isOwnGoal}`}>
          {player}
          {goals > 1 && ` ×${goals}`}
          {isOwnGoal && ` (${text.premierLeague.ownGoal})`}
        </li>
      ))}
    </ul>
  )
}
