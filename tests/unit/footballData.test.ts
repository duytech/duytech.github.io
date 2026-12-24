import { expect, test } from 'vitest'
import { createFootballData, roundsToFetch, seasonOf, type FantasyFixture } from '../../scripts/footballData'
import { matchStatus, type Match } from '../../src/premierLeague/matches'

const TEAMS = [
  { id: 1, name: 'Man Utd' },
  { id: 2, name: 'Brighton' },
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
}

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
  const footballData = createFootballData(TEAMS, [NEXT_FIXTURE, FINISHED_FIXTURE], [SPORTS_DB_MATCH])
  const [finishedMatch, nextMatch] = footballData.matches
  expect(footballData.season).toBe('2026-2027')
  expect(finishedMatch).toEqual({ ...SPORTS_DB_MATCH, idEvent: '10', intHomeScore: '0', intAwayScore: '2', strStatus: 'FT' })
  expect(matchStatus(nextMatch)).toBe('scheduled')
  expect(nextMatch).toMatchObject({
    strTimestamp: '2027-02-09T20:15:00',
    strHomeTeam: 'Brighton and Hove Albion',
    strHomeTeamBadge: 'brighton.png',
    strVideo: null,
  })
})

test('createFootballData knows live matches and matches without a date', () => {
  const liveFixture = { ...FINISHED_FIXTURE, finished_provisional: false }
  const postponedFixture = { ...NEXT_FIXTURE, event: null, kickoff_time: null }
  const footballData = createFootballData(TEAMS, [liveFixture, postponedFixture], [SPORTS_DB_MATCH])
  const [liveMatch, postponedMatch] = footballData.matches
  expect(matchStatus(liveMatch)).toBe('live')
  expect(postponedMatch.strTimestamp).toBeNull()
})

test('createFootballData refuses a team TheSportsDB does not know', () => {
  const teams = [...TEAMS, { id: 3, name: 'Real Madrid' }]
  expect(() => createFootballData(teams, [FINISHED_FIXTURE], [SPORTS_DB_MATCH])).toThrow('Real Madrid')
})

test('roundsToFetch lists the finished rounds without a video, latest first', () => {
  const olderFixture = { ...FINISHED_FIXTURE, id: 9, event: 2 }
  const fixtures = [olderFixture, FINISHED_FIXTURE, NEXT_FIXTURE]
  expect(roundsToFetch(fixtures, [])).toEqual([1, 3, 2])

  const matchWithVideo = { ...SPORTS_DB_MATCH, idEvent: '10' }
  expect(roundsToFetch(fixtures, [matchWithVideo])).toEqual([2])
  expect(roundsToFetch(fixtures, [{ ...matchWithVideo, strVideo: null }])).toEqual([3, 2])
})

test('createFootballData keeps the badges and videos of the previous file', () => {
  const previousData = createFootballData(TEAMS, [FINISHED_FIXTURE], [SPORTS_DB_MATCH])
  expect(createFootballData(TEAMS, [FINISHED_FIXTURE], previousData.matches)).toEqual(previousData)
})

test('seasonOf needs a kick-off time', () => {
  expect(seasonOf([NEXT_FIXTURE, FINISHED_FIXTURE])).toBe('2026-2027')
  expect(() => seasonOf([])).toThrow()
})
