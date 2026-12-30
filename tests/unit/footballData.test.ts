import { expect, test } from 'vitest'
import { createFootballData, roundsToFetch, seasonOf, type FantasyFixture } from '../../scripts/footballData'
import { matchStatus, type Match } from '../../src/premierLeague/matches'

const TEAMS = [
  { id: 1, name: 'Man Utd' },
  { id: 2, name: 'Brighton' },
]

const PLAYERS = [
  { id: 101, web_name: 'Maguire' },
  { id: 201, web_name: 'Welbeck' },
  { id: 202, web_name: 'Mitoma' },
]

const FINISHED_FIXTURE: FantasyFixture = {
  id: 10,
  event: 3,
  kickoff_time: '2026-09-12T14:00:00Z',
  team_h: 1,
  team_a: 2,
  team_h_score: 0,
  team_a_score: 2,
  finished_provisional: true,
  stats: [],
}

const NEXT_FIXTURE: FantasyFixture = {
  id: 11,
  event: 25,
  kickoff_time: '2027-02-09T20:15:00Z',
  team_h: 2,
  team_a: 1,
  team_h_score: null,
  team_a_score: null,
  finished_provisional: false,
  stats: [],
}

const OLDER_FIXTURE: FantasyFixture = { ...FINISHED_FIXTURE, id: 9, event: 2 }

const ROUND_FIXTURES = [OLDER_FIXTURE, FINISHED_FIXTURE, NEXT_FIXTURE]

const SPORTS_DB_MATCH: Match = {
  idEvent: '99',
  strTimestamp: '2026-09-12T14:00:00',
  strHomeTeam: 'Manchester United',
  strAwayTeam: 'Brighton and Hove Albion',
  strHomeTeamBadge: 'united.png',
  strAwayTeamBadge: 'brighton.png',
  intHomeScore: null,
  intAwayScore: null,
  strStatus: 'NS',
  strPostponed: 'no',
  strVideo: 'https://www.youtube.com/watch?v=abc',
}

test('createFootballData combines both sources, earliest match first', () => {
  const footballData = createFootballData(TEAMS, PLAYERS, [NEXT_FIXTURE, FINISHED_FIXTURE], [SPORTS_DB_MATCH])
  const [finishedMatch, nextMatch] = footballData.matches
  const nextMatchStatus = matchStatus(nextMatch)

  expect(footballData.season).toBe('2026-2027')
  expect(finishedMatch).toEqual({ ...SPORTS_DB_MATCH, idEvent: '10', intHomeScore: '0', intAwayScore: '2', strStatus: 'FT', homeScorers: [], awayScorers: [] })
  expect(nextMatchStatus).toBe('scheduled')
  expect(nextMatch).toMatchObject({
    strTimestamp: '2027-02-09T20:15:00',
    strHomeTeam: 'Brighton and Hove Albion',
    strHomeTeamBadge: 'brighton.png',
    strVideo: null,
  })
})

test('createFootballData lists an own goal under the team it counts for', () => {
  const fixture: FantasyFixture = {
    ...FINISHED_FIXTURE,
    team_h_score: 1,
    team_a_score: 3,
    stats: [
      { identifier: 'goals_scored', h: [], a: [{ element: 201, value: 2 }] },
      { identifier: 'assists', h: [], a: [{ element: 202, value: 1 }] },
      { identifier: 'own_goals', h: [{ element: 101, value: 1 }], a: [{ element: 202, value: 1 }] },
    ],
  }

  const footballData = createFootballData(TEAMS, PLAYERS, [fixture], [SPORTS_DB_MATCH])
  const [match] = footballData.matches

  expect(match.homeScorers).toEqual([{ player: 'Mitoma', goals: 1, isOwnGoal: true }])
  expect(match.awayScorers).toEqual([
    { player: 'Welbeck', goals: 2, isOwnGoal: false },
    { player: 'Maguire', goals: 1, isOwnGoal: true },
  ])
})

test('createFootballData leaves out a scorer it does not know', () => {
  const stats = [{ identifier: 'goals_scored', h: [], a: [{ element: 999, value: 1 }, { element: 201, value: 1 }] }]

  const footballData = createFootballData(TEAMS, PLAYERS, [{ ...FINISHED_FIXTURE, stats }], [SPORTS_DB_MATCH])

  expect(footballData.matches[0].awayScorers).toEqual([{ player: 'Welbeck', goals: 1, isOwnGoal: false }])
})

test('createFootballData knows a live match', () => {
  const liveFixture = { ...FINISHED_FIXTURE, finished_provisional: false }

  const footballData = createFootballData(TEAMS, PLAYERS, [liveFixture], [SPORTS_DB_MATCH])
  const [liveMatch] = footballData.matches
  const liveMatchStatus = matchStatus(liveMatch)

  expect(liveMatchStatus).toBe('live')
})

test('createFootballData keeps a match without a date', () => {
  const postponedFixture = { ...NEXT_FIXTURE, event: null, kickoff_time: null }

  const footballData = createFootballData(TEAMS, PLAYERS, [FINISHED_FIXTURE, postponedFixture], [SPORTS_DB_MATCH])
  const [, postponedMatch] = footballData.matches

  expect(postponedMatch.strTimestamp).toBeNull()
})

test('createFootballData refuses a team TheSportsDB does not know', () => {
  const teams = [...TEAMS, { id: 3, name: 'Real Madrid' }]

  const createWithUnknownTeam = () => createFootballData(teams, PLAYERS, [FINISHED_FIXTURE], [SPORTS_DB_MATCH])

  expect(createWithUnknownTeam).toThrow('Real Madrid')
})

test('roundsToFetch lists the finished rounds, latest first, after the first round', () => {
  const rounds = roundsToFetch(ROUND_FIXTURES, [])

  expect(rounds).toEqual([1, 3, 2])
})

test('roundsToFetch leaves out a round that has its video', () => {
  const matchWithVideo = { ...SPORTS_DB_MATCH, idEvent: '10' }

  const rounds = roundsToFetch(ROUND_FIXTURES, [matchWithVideo])

  expect(rounds).toEqual([2])
})

test('roundsToFetch keeps a round whose match has no video', () => {
  const matchWithoutVideo = { ...SPORTS_DB_MATCH, idEvent: '10', strVideo: null }

  const rounds = roundsToFetch(ROUND_FIXTURES, [matchWithoutVideo])

  expect(rounds).toEqual([3, 2])
})

test('createFootballData keeps the badges and videos of the previous file', () => {
  const previousData = createFootballData(TEAMS, PLAYERS, [FINISHED_FIXTURE], [SPORTS_DB_MATCH])

  const footballData = createFootballData(TEAMS, PLAYERS, [FINISHED_FIXTURE], previousData.matches)

  expect(footballData).toEqual(previousData)
})

test('seasonOf reads the season from the kick-off times', () => {
  const season = seasonOf([NEXT_FIXTURE, FINISHED_FIXTURE])

  expect(season).toBe('2026-2027')
})

test('seasonOf refuses fixtures without a kick-off time', () => {
  const readSeason = () => seasonOf([])

  expect(readSeason).toThrow('no kick-off times')
})
