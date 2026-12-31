import { useText } from '../i18n.ts'
import { createKickoffFormatter } from '../utils.ts'
import { HighlightsLink } from './HighlightsLink.tsx'
import { kickoffDate, matchStatus, type Match } from './matches.ts'
import { ScorerList } from './ScorerList.tsx'
import { TeamName } from './TeamName.tsx'
import './MatchTable.css'

interface MatchTableProps {
  matches: Match[]
}

export function MatchTable({ matches }: MatchTableProps) {
  const text = useText()
  const kickoffFormatter = createKickoffFormatter(text.locale)

  function kickoffText(match: Match): string {
    const kickoff = kickoffDate(match)

    return kickoff ? kickoffFormatter.format(kickoff) : text.premierLeague.kickoffUnknown
  }

  function scoreText(match: Match): string {
    const status = matchStatus(match)
    if (status === 'postponed') {
      return text.premierLeague.postponed
    }
    if (status === 'scheduled') {
      return '–'
    }
    const score = `${match.intHomeScore} – ${match.intAwayScore}`

    return status === 'live' ? `${score} (${text.premierLeague.live})` : score
  }

  return (
    <div className="table-scroll">
      <table className="schedule match-table">
        <thead>
          <tr>
            <th scope="col">{text.premierLeague.kickoff}</th>
            <th scope="col">{text.premierLeague.homeTeam}</th>
            <th scope="col">{text.premierLeague.score}</th>
            <th scope="col">{text.premierLeague.awayTeam}</th>
          </tr>
        </thead>
        <tbody>
          {matches.map((match) => (
            <tr key={match.idEvent}>
              <td>{kickoffText(match)}</td>
              <td>
                <TeamName name={match.strHomeTeam} badgeUrl={match.strHomeTeamBadge} />
                <ScorerList scorers={match.homeScorers} />
              </td>
              <td>
                {scoreText(match)}
                <HighlightsLink match={match} />
              </td>
              <td>
                <TeamName name={match.strAwayTeam} badgeUrl={match.strAwayTeamBadge} />
                <ScorerList scorers={match.awayScorers} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
