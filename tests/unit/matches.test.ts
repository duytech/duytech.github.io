import { expect, test } from 'vitest'
import { kickoffDate, matchStatus, sortByKickoff, type Match } from '../../src/premierLeague/matches'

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
}

test('kickoffDate reads the time as UTC', () => {
  expect(kickoffDate(SCHEDULED_MATCH)?.toISOString()).toBe('2026-12-26T12:30:00.000Z')
  expect(kickoffDate({ ...SCHEDULED_MATCH, strTimestamp: null })).toBeUndefined()
})

test.each([
  [{}, 'scheduled'],
  [{ intHomeScore: '0', intAwayScore: '0', strStatus: '1H' }, 'live'],
  [{ intHomeScore: '0', intAwayScore: '0', strStatus: 'FT' }, 'finished'],
  [{ strPostponed: 'yes' }, 'postponed'],
])('a match with %o is %s', (changes, status) => {
  expect(matchStatus({ ...SCHEDULED_MATCH, ...changes })).toBe(status)
})

test('sortByKickoff puts the earliest first and unknown times last', () => {
  const unknown = { ...SCHEDULED_MATCH, idEvent: 'unknown', strTimestamp: null }
  const late = { ...SCHEDULED_MATCH, idEvent: 'late', strTimestamp: '2026-12-27T14:00:00' }
  const sortedMatches = sortByKickoff([unknown, late, SCHEDULED_MATCH])
  expect(sortedMatches).toEqual([SCHEDULED_MATCH, late, unknown])
})
