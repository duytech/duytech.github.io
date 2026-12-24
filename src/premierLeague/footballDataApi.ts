import { fetchJson } from '../apiUtils.ts'
import type { Match } from './matches.ts'

// The "Update football data" workflow writes this file, because browsers cannot read Fantasy Premier League.
const FOOTBALL_DATA_URL = 'https://raw.githubusercontent.com/duytech/duytech.github.io/football-data/premierLeague.json'

export interface FootballData {
  /** E.g. "2026-2027". */
  season: string
  /** Every match of the season, earliest first. */
  matches: Match[]
}

export function fetchFootballData(signal: AbortSignal): Promise<FootballData> {
  return fetchJson<FootballData>(FOOTBALL_DATA_URL, {}, signal)
}
