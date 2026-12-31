import { highlightsUrl, vietnameseHighlightsSearchUrl, type Match } from './matches.ts'
import './HighlightsLink.css'

interface HighlightsLinkProps {
  match: Match
}

export function HighlightsLink({ match }: HighlightsLinkProps) {
  const englishUrl = highlightsUrl(match)
  const vietnameseUrl = vietnameseHighlightsSearchUrl(match)
  const teams = `${match.strHomeTeam} – ${match.strAwayTeam}`

  function renderLink(url: string | undefined, language: string) {
    if (!url) {
      return null
    }

    return (
      <a className="highlights-link" href={url} target="_blank" rel="noreferrer" aria-label={`Video ${language}: ${teams}`}>
        ▶&#xFE0E; {language}
      </a>
    )
  }

  return (
    <div className="highlights-links">
      {renderLink(vietnameseUrl, 'VI')}
      {renderLink(englishUrl, 'EN')}
    </div>
  )
}
