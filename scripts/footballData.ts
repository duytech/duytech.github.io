import type { FootballData } from '../src/premierLeague/footballDataApi.ts'
import { sortByKickoff, type Match, type Scorer } from '../src/premierLeague/matches.ts'

/** A team as Fantasy Premier League sends it, only the fields the script uses. */
export interface FantasyTeam {
  id: number
  name: string
}

/** A player as Fantasy Premier League sends it, only the fields the script uses. */
export interface FantasyPlayer {
  id: number
  /** The short name, e.g. "Havertz". */
  web_name: string
}

interface FantasyPlayerCount {
  /** The id of the player. */
  element: number
  value: number
}

interface FantasyStatistic {
  /** E.g. "goals_scored" or "own_goals". */
  identifier: string
  /** The players of the home team. */
  h: FantasyPlayerCount[]
  /** The players of the away team. */
  a: FantasyPlayerCount[]
}

/** A match as Fantasy Premier League sends it, only the fields the script uses. */
export interface FantasyFixture {
  id: number
  /** The round; null while a postponed match has no new date. */
  event: number | null
  /** E.g. "2026-12-26T12:30:00Z". */
  kickoff_time: string | null
  team_h: number
  team_a: number
  /** Null until the match starts. */
  team_h_score: number | null
  team_a_score: number | null
  /** True from the final whistle; "finished" only follows when the fantasy points are final. */
  finished_provisional: boolean
  /** Empty until the match starts. */
  stats: FantasyStatistic[]
}

// The other teams have the same name in TheSportsDB, or the start of it, e.g. "Brighton".
const FULL_NAMES: Record<string, string> = {
  'Man City': 'Manchester City',
  'Man Utd': 'Manchester United',
  "Nott'm Forest": 'Nottingham Forest',
  Spurs: 'Tottenham Hotspur',
}

/** E.g. "2026-2027". */
export function seasonOf(fixtures: FantasyFixture[]): string {
  const kickoffTimes = fixtures.flatMap((fixture) => fixture.kickoff_time ?? [])
  const firstKickoffTime = kickoffTimes.toSorted()[0]
  if (!firstKickoffTime) {
    throw new Error('Fantasy Premier League has no kick-off times')
  }
  const firstYear = Number(firstKickoffTime.slice(0, 4))

  return `${firstYear}-${firstYear + 1}`
}

/** The rounds with a finished match that has no video yet, latest first. Without known matches also round 1, for the teams. */
export function roundsToFetch(fixtures: FantasyFixture[], knownMatches: Match[]): number[] {
  const matchesWithVideo = knownMatches.filter((match) => match.strVideo)
  const idsWithVideo = new Set(matchesWithVideo.map((match) => match.idEvent))
  const fixturesWithoutVideo = fixtures.filter(
    (fixture) => fixture.finished_provisional && !idsWithVideo.has(String(fixture.id)),
  )
  const roundsWithoutVideo = fixturesWithoutVideo.flatMap((fixture) => fixture.event ?? [])
  const latestFirst = roundsWithoutVideo.toSorted((first, second) => second - first)
  const roundsForTeams = knownMatches.length === 0 ? [1] : []

  return [...new Set([...roundsForTeams, ...latestFirst])]
}

function findFullName(fantasyName: string, fullNames: string[]): string {
  const expectedName = FULL_NAMES[fantasyName] ?? fantasyName
  const fullName = fullNames.find((name) => name.startsWith(expectedName))
  if (!fullName) {
    throw new Error(`TheSportsDB has no team called ${expectedName}`)
  }

  return fullName
}

function scoreText(score: number | null): string | null {
  return score === null ? null : String(score)
}

function scorersOf(
  fixture: FantasyFixture,
  identifier: 'goals_scored' | 'own_goals',
  side: 'h' | 'a',
  playerNames: Map<number, string>,
): Scorer[] {
  const statistic = fixture.stats.find((candidate) => candidate.identifier === identifier)
  const playerCounts = statistic?.[side] ?? []
  const isOwnGoal = identifier === 'own_goals'

  return playerCounts.flatMap(({ element, value }) => {
    const player = playerNames.get(element)

    // One unknown player should not stop the whole update.
    return player ? [{ player, goals: value, isOwnGoal }] : []
  })
}

/** Fixtures, scores and scorers from Fantasy Premier League, with the team names, badges and videos of TheSportsDB. */
export function createFootballData(
  teams: FantasyTeam[],
  players: FantasyPlayer[],
  fixtures: FantasyFixture[],
  sportsDbMatches: Match[],
): FootballData {
  const badges = new Map<string, string | null>()
  const videos = new Map<string, string | null>()
  for (const match of sportsDbMatches) {
    badges.set(match.strHomeTeam, match.strHomeTeamBadge)
    badges.set(match.strAwayTeam, match.strAwayTeamBadge)
    videos.set(`${match.strHomeTeam} - ${match.strAwayTeam}`, match.strVideo)
  }

  const fullNames = [...badges.keys()]
  const nameById = new Map(teams.map((team) => [team.id, findFullName(team.name, fullNames)]))
  const playerNames = new Map(players.map((player) => [player.id, player.web_name]))

  const matches = fixtures.map((fixture): Match => {
    const homeTeam = nameById.get(fixture.team_h)!
    const awayTeam = nameById.get(fixture.team_a)!
    const hasStarted = fixture.team_h_score !== null
    const startedStatus = fixture.finished_provisional ? 'FT' : 'LIVE'
    const homeGoals = scorersOf(fixture, 'goals_scored', 'h', playerNames)
    const awayGoals = scorersOf(fixture, 'goals_scored', 'a', playerNames)
    const homeOwnGoals = scorersOf(fixture, 'own_goals', 'h', playerNames)
    const awayOwnGoals = scorersOf(fixture, 'own_goals', 'a', playerNames)

    return {
      idEvent: String(fixture.id),
      strTimestamp: fixture.kickoff_time?.replace('Z', '') ?? null,
      strHomeTeam: homeTeam,
      strAwayTeam: awayTeam,
      strHomeTeamBadge: badges.get(homeTeam) ?? null,
      strAwayTeamBadge: badges.get(awayTeam) ?? null,
      intHomeScore: scoreText(fixture.team_h_score),
      intAwayScore: scoreText(fixture.team_a_score),
      strStatus: hasStarted ? startedStatus : 'NS',
      strPostponed: 'no',
      strVideo: videos.get(`${homeTeam} - ${awayTeam}`) ?? null,
      homeScorers: [...homeGoals, ...awayOwnGoals],
      awayScorers: [...awayGoals, ...homeOwnGoals],
    }
  })

  return { season: seasonOf(fixtures), matches: sortByKickoff(matches) }
}
