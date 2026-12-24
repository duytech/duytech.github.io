import { fetchJson } from '../apiUtils.ts'
import { sortByKickoff, type Match } from './matches.ts'

// 123 is TheSportsDB's public free key, limited to 30 requests per minute.
const API_URL = 'https://www.thesportsdb.com/api/v1/json/123'
const PREMIER_LEAGUE_ID = '4328'

export interface SeasonRound {
  /** E.g. "2026-2027". */
  season: string
  round: number
}

interface RoundOfMatch {
  strSeason: string
  intRound: string
}

// The API sends null instead of an empty list.
interface EventsBody<Event> {
  events: Event[] | null
}

async function fetchRoundOfFirstMatch(endpoint: string, signal: AbortSignal): Promise<SeasonRound | undefined> {
  const parameters = { id: PREMIER_LEAGUE_ID }
  const body = await fetchJson<EventsBody<RoundOfMatch>>(`${API_URL}/${endpoint}`, parameters, signal)
  const firstMatch = body.events?.[0]
  if (!firstMatch) {
    return undefined
  }

  return { season: firstMatch.strSeason, round: Number(firstMatch.intRound) }
}

/** The round of the next match, or of the last one played when the season is over. */
export async function fetchCurrentRound(signal: AbortSignal): Promise<SeasonRound> {
  const nextRound = await fetchRoundOfFirstMatch('eventsnextleague.php', signal)
  const currentRound = nextRound ?? (await fetchRoundOfFirstMatch('eventspastleague.php', signal))
  if (!currentRound) {
    throw new Error('TheSportsDB has no Premier League matches')
  }

  return currentRound
}

export async function fetchMatches({ season, round }: SeasonRound, signal: AbortSignal): Promise<Match[]> {
  const parameters = { id: PREMIER_LEAGUE_ID, s: season, r: String(round) }
  const body = await fetchJson<EventsBody<Match>>(`${API_URL}/eventsround.php`, parameters, signal)
  const matches = body.events ?? []

  return sortByKickoff(matches)
}
