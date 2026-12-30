import { expect, test } from 'vitest'
import {
  addScorers,
  highlightsUrl,
  kickoffDate,
  matchesOfTeam,
  matchStatus,
  sortByKickoff,
  teamNames,
  vietnameseHighlightsSearchUrl,
  type Match,
} from '../../src/premierLeague/matches'

const SCHEDULED_MATCH: Match = {
  idEvent: '1',
  strTimestamp: '2026-12-26T12:30:00',
  strHomeTeam: 'Aston Villa',
  strAwayTeam: 'Leeds United',
  strHomeTeamBadge: null,
  strAwayTeamBadge: null,
  intHomeScore: null,
  intAwayScore: null,
  strStatus: 'NS',
  strPostponed: 'no',
  strVideo: null,
}

const FINISHED_MATCH: Match = { ...SCHEDULED_MATCH, intHomeScore: '2', intAwayScore: '1', strStatus: 'FT' }

/** The same teams as SCHEDULED_MATCH, with home and away swapped. */
const RETURN_MATCH: Match = { ...SCHEDULED_MATCH, strHomeTeam: 'Leeds United', strAwayTeam: 'Aston Villa' }

const OTHER_MATCH: Match = { ...SCHEDULED_MATCH, strHomeTeam: 'Leeds United', strAwayTeam: 'Arsenal' }

const VIDEO_URL = 'https://www.youtube.com/watch?v=abc'

test('kickoffDate reads the time as UTC', () => {
  const kickoff = kickoffDate(SCHEDULED_MATCH)

  expect(kickoff?.toISOString()).toBe('2026-12-26T12:30:00.000Z')
})

test('kickoffDate is undefined for a match without a time', () => {
  const matchWithoutTime = { ...SCHEDULED_MATCH, strTimestamp: null }

  const kickoff = kickoffDate(matchWithoutTime)

  expect(kickoff).toBeUndefined()
})

test.each([
  [{}, 'scheduled'],
  [{ intHomeScore: '0', intAwayScore: '0', strStatus: '1H' }, 'live'],
  [{ intHomeScore: '0', intAwayScore: '0', strStatus: 'FT' }, 'finished'],
  [{ strPostponed: 'yes' }, 'postponed'],
])('a match with %o is %s', (changes, expectedStatus) => {
  const match = { ...SCHEDULED_MATCH, ...changes }

  const status = matchStatus(match)

  expect(status).toBe(expectedStatus)
})

test('highlightsUrl is the YouTube video of a finished match', () => {
  const finishedMatch = { ...FINISHED_MATCH, strVideo: VIDEO_URL }

  const url = highlightsUrl(finishedMatch)

  expect(url).toBe(VIDEO_URL)
})

test.each([
  [{ strStatus: '2H' }],
  [{ strVideo: '' }],
  [{ strVideo: null }],
  [{ strVideo: 'javascript:alert(1)' }],
])('highlightsUrl is undefined for a finished match changed by %o', (changes) => {
  const match = { ...FINISHED_MATCH, strVideo: VIDEO_URL, ...changes }

  const url = highlightsUrl(match)

  expect(url).toBeUndefined()
})

test('vietnameseHighlightsSearchUrl searches for both teams of a finished match', () => {
  const searchUrl = vietnameseHighlightsSearchUrl(FINISHED_MATCH)

  expect(searchUrl).toBe(
    'https://www.youtube.com/@FPTBongDaOfficial/search?query=highlights+Aston+Villa+-+Leeds+United',
  )
})

test.each([
  ['scheduled', SCHEDULED_MATCH],
  ['live', { ...FINISHED_MATCH, strStatus: '2H' }],
  ['postponed', { ...FINISHED_MATCH, strPostponed: 'yes' }],
])('vietnameseHighlightsSearchUrl is undefined for a %s match', (_status, match) => {
  const searchUrl = vietnameseHighlightsSearchUrl(match)

  expect(searchUrl).toBeUndefined()
})

test('teamNames lists each team once', () => {
  const names = teamNames([RETURN_MATCH, SCHEDULED_MATCH, OTHER_MATCH])

  expect(names).toEqual(['Aston Villa', 'Leeds United'])
})

test('matchesOfTeam finds the home and away matches of a team', () => {
  const villaMatches = matchesOfTeam([RETURN_MATCH, SCHEDULED_MATCH, OTHER_MATCH], 'Aston Villa')

  expect(villaMatches).toEqual([RETURN_MATCH, SCHEDULED_MATCH])
})

test('addScorers finds the match by its teams, not by its id or the return match', () => {
  const homeScorers = [{ player: 'Watkins', goals: 2, isOwnGoal: false }]
  const sameMatch = { ...SCHEDULED_MATCH, idEvent: '20', homeScorers, awayScorers: [] }

  const [match, matchWithoutScorers] = addScorers([SCHEDULED_MATCH, RETURN_MATCH], [sameMatch])

  expect(match).toEqual({ ...SCHEDULED_MATCH, homeScorers, awayScorers: [] })
  expect(matchWithoutScorers.homeScorers).toBeUndefined()
})

test('sortByKickoff puts the earliest first and unknown times last', () => {
  const unknown = { ...SCHEDULED_MATCH, idEvent: 'unknown', strTimestamp: null }
  const late = { ...SCHEDULED_MATCH, idEvent: 'late', strTimestamp: '2026-12-27T14:00:00' }

  const sortedMatches = sortByKickoff([unknown, late, SCHEDULED_MATCH])

  expect(sortedMatches).toEqual([SCHEDULED_MATCH, late, unknown])
})
