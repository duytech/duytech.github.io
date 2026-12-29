// Combines Fantasy Premier League and TheSportsDB into one file for the Premier League page.
// Run with `npm run update:football -- <file>`. Badges and videos already in the file are kept.
import { existsSync } from 'node:fs'
import { readFile, writeFile } from 'node:fs/promises'
import { fetchJson } from '../src/apiUtils.ts'
import type { FootballData } from '../src/premierLeague/footballDataApi.ts'
import type { Match } from '../src/premierLeague/matches.ts'
import { fetchMatches } from '../src/premierLeague/matchesApi.ts'
import {
  createFootballData,
  roundsToFetch,
  seasonOf,
  type FantasyFixture,
  type FantasyPlayer,
  type FantasyTeam,
} from './footballData.ts'

const FANTASY_URL = 'https://fantasy.premierleague.com/api'
const REQUEST_TIMEOUT = 30_000
// TheSportsDB blocks for two minutes after about 10 requests. The next runs fetch the other rounds.
const MAX_ROUNDS_PER_RUN = 8

const dataFile = process.argv[2]
if (!dataFile) {
  throw new Error('Pass the data file, e.g. premierLeague.json')
}

async function readKnownMatches(season: string): Promise<Match[]> {
  if (!existsSync(dataFile)) {
    return []
  }
  const fileText = await readFile(dataFile, 'utf8')
  const previousData = JSON.parse(fileText) as FootballData

  return previousData.season === season ? previousData.matches : []
}

const overview = await fetchJson<{ teams: FantasyTeam[]; elements: FantasyPlayer[] }>(
  `${FANTASY_URL}/bootstrap-static/`,
  {},
  AbortSignal.timeout(REQUEST_TIMEOUT),
)
const fixtures = await fetchJson<FantasyFixture[]>(`${FANTASY_URL}/fixtures/`, {}, AbortSignal.timeout(REQUEST_TIMEOUT))
const season = seasonOf(fixtures)
const knownMatches = await readKnownMatches(season)

const sportsDbMatches = [...knownMatches]
const rounds = roundsToFetch(fixtures, knownMatches).slice(0, MAX_ROUNDS_PER_RUN)
for (const round of rounds) {
  try {
    const roundMatches = await fetchMatches({ season, round }, AbortSignal.timeout(REQUEST_TIMEOUT))
    sportsDbMatches.push(...roundMatches)
  } catch (error) {
    // The fixtures and scores are still worth saving; the next run fetches the missing videos.
    console.warn(`TheSportsDB failed for round ${round}:`, error)
    break
  }
}

const footballData = createFootballData(overview.teams, overview.elements, fixtures, sportsDbMatches)
await writeFile(dataFile, `${JSON.stringify(footballData, null, 1)}\n`)
const videoCount = footballData.matches.filter((match) => match.strVideo).length
console.log(`Saved ${footballData.matches.length} matches of ${season}, ${videoCount} with a video; rounds without all videos before this run: ${rounds.join(', ')}`)
