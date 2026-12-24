import { useText } from '../i18n.ts'
import { highlightsUrl, type Match } from './matches.ts'

interface HighlightsLinkProps {
  match: Match
}

export function HighlightsLink({ match }: HighlightsLinkProps) {
  const text = useText()
  const url = highlightsUrl(match)
  if (!url) {
    return null
  }
  const label = `${text.premierLeague.highlights}: ${match.strHomeTeam} – ${match.strAwayTeam}`

  return (
    <a className="highlights-link" href={url} target="_blank" rel="noreferrer" aria-label={label}>
      {text.premierLeague.highlights}
    </a>
  )
}
