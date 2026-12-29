import { useState } from 'react'
import { useText } from '../i18n.ts'
import { addScorers, FIRST_ROUND, LAST_ROUND, matchesOfTeam, teamNames } from './matches.ts'
import type { SeasonRound } from './matchesApi.ts'
import { MatchTable } from './MatchTable.tsx'
import { TeamSelect } from './TeamSelect.tsx'
import { useFootballData } from './useFootballData.ts'
import { useMatches, type RoundSelection } from './useMatches.ts'

export function PremierLeaguePage() {
  const text = useText()
  const [selection, setSelection] = useState<RoundSelection>({})
  const loaded = useMatches(selection)
  const footballData = useFootballData()
  const [team, setTeam] = useState<string>()
  const seasonRound = selection.seasonRound ?? loaded?.seasonRound
  const isSameSeason = footballData?.season === seasonRound?.season
  const matchesWithScorers = isSameSeason ? footballData?.matches : undefined
  const matches = loaded?.matches && addScorers(loaded.matches, matchesWithScorers ?? [])

  function chooseRound({ season }: SeasonRound, round: number) {
    setSelection({ seasonRound: { season, round } })
  }

  function retry() {
    // A new object makes useMatches load again.
    setSelection({ ...selection })
  }

  return (
    <>
      <h1>{text.premierLeague.title}</h1>
      {footballData && <TeamSelect teams={teamNames(footballData.matches)} value={team} onChange={setTeam} />}

      {footballData && team ? (
        <>
          <h2>
            {team} ({footballData.season})
          </h2>
          <div className="salary-results">
            <MatchTable matches={matchesOfTeam(footballData.matches, team)} />
          </div>
        </>
      ) : (
        <>
          {seasonRound && (
            <>
              <h2>
                {text.premierLeague.round} {seasonRound.round} ({seasonRound.season})
              </h2>
              <div className="date-shortcuts">
                <button
                  type="button"
                  disabled={seasonRound.round <= FIRST_ROUND}
                  onClick={() => chooseRound(seasonRound, seasonRound.round - 1)}
                >
                  {text.premierLeague.previousRound}
                </button>
                <button
                  type="button"
                  disabled={seasonRound.round >= LAST_ROUND}
                  onClick={() => chooseRound(seasonRound, seasonRound.round + 1)}
                >
                  {text.premierLeague.nextRound}
                </button>
              </div>
            </>
          )}

          <div aria-live="polite">
            {!loaded && <p className="hint">{text.premierLeague.loading}</p>}
            {loaded && !matches && (
              <div className="date-shortcuts">
                <span>{text.premierLeague.loadFailed}</span>
                <button type="button" onClick={retry}>
                  {text.premierLeague.retry}
                </button>
              </div>
            )}
            {matches?.length === 0 && <p>{text.premierLeague.noMatches}</p>}
            {matches && matches.length > 0 && (
              <div className="salary-results">
                <MatchTable matches={matches} />
              </div>
            )}
          </div>
        </>
      )}

      {footballData && <p className="hint">{text.premierLeague.footballDataHint}</p>}
      <p className="hint">{text.premierLeague.kickoffHint}</p>
      <p className="hint">
        {text.premierLeague.credit} <a href="https://www.thesportsdb.com/">TheSportsDB</a>
        {footballData && (
          <>
            , <a href="https://fantasy.premierleague.com/">Fantasy Premier League</a>
          </>
        )}
      </p>
    </>
  )
}
