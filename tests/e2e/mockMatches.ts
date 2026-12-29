import type { Page } from '@playwright/test'

const API_URL = 'https://www.thesportsdb.com/api/v1/json/123'
export const NEXT_MATCH_URL = `${API_URL}/eventsnextleague.php*`
export const LAST_MATCH_URL = `${API_URL}/eventspastleague.php*`
export const ROUND_URL = `${API_URL}/eventsround.php*`

export const FOOTBALL_DATA_URL = 'https://raw.githubusercontent.com/duytech/duytech.github.io/football-data/premierLeague.json*'

const BADGE_URL = 'https://r2.thesportsdb.com/images/media/team/badge'
const BADGE_IMAGE = '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><circle cx="50" cy="50" r="50"/></svg>'

const SCHEDULED = { intHomeScore: null, intAwayScore: null, strStatus: 'NS', strPostponed: 'no', strVideo: null }

const ROUND_16 = [
  {
    idEvent: '162',
    strTimestamp: '2026-12-20T16:30:00',
    strHomeTeam: 'Manchester United',
    strAwayTeam: 'Bournemouth',
    strHomeTeamBadge: `${BADGE_URL}/united.png`,
    strAwayTeamBadge: `${BADGE_URL}/bournemouth.png`,
    intHomeScore: '3',
    intAwayScore: '2',
    strStatus: 'FT',
    strPostponed: 'no',
    strVideo: 'https://www.youtube.com/watch?v=abc',
  },
  {
    idEvent: '161',
    strTimestamp: '2026-12-21T20:00:00',
    strHomeTeam: 'Chelsea',
    strAwayTeam: 'Aston Villa',
    strHomeTeamBadge: null,
    strAwayTeamBadge: null,
    intHomeScore: '2',
    intAwayScore: '1',
    strStatus: 'FT',
    strPostponed: 'no',
    strVideo: null,
  },
]

// Only the football data has scorers, and it has its own match ids.
const ROUND_16_WITH_SCORERS = ROUND_16.map((match) => {
  if (match.strHomeTeam !== 'Chelsea') {
    return match
  }
  const homeScorers = [
    { player: 'Palmer', goals: 1, isOwnGoal: false },
    { player: 'Konsa', goals: 1, isOwnGoal: true },
  ]
  const awayScorers = [{ player: 'Watkins', goals: 1, isOwnGoal: false }]

  return { ...match, idEvent: '16', homeScorers, awayScorers }
})

// Not in kick-off order, like the API may send them.
const ROUND_17 = [
  {
    ...SCHEDULED,
    idEvent: '172',
    strTimestamp: '2026-12-26T20:00:00',
    strHomeTeam: 'Newcastle United',
    strAwayTeam: 'Wolverhampton Wanderers',
    strHomeTeamBadge: `${BADGE_URL}/newcastle.png`,
    strAwayTeamBadge: null,
  },
  {
    ...SCHEDULED,
    idEvent: '171',
    strTimestamp: '2026-12-26T12:30:00',
    strHomeTeam: 'Aston Villa',
    strAwayTeam: 'Leeds United',
    strHomeTeamBadge: `${BADGE_URL}/villa.png`,
    strAwayTeamBadge: `${BADGE_URL}/leeds.png`,
  },
]

const MATCHES_BY_ROUND: Record<string, unknown[]> = { 16: ROUND_16, 17: ROUND_17 }

export function roundOfMatch(round: number) {
  return { events: [{ strSeason: '2026-2027', intRound: String(round) }] }
}

/** Answers every request for matches, so the tests never need the network. Round 17 is the current one. */
export async function mockMatches(page: Page) {
  await page.route(NEXT_MATCH_URL, (route) => route.fulfill({ json: roundOfMatch(17) }))
  await page.route(LAST_MATCH_URL, (route) => route.fulfill({ json: roundOfMatch(38) }))
  await page.route(FOOTBALL_DATA_URL, (route) => {
    const matches = [...ROUND_16_WITH_SCORERS, ...ROUND_17]

    return route.fulfill({ json: { season: '2026-2027', matches } })
  })
  await page.route(`${BADGE_URL}/**`, (route) => route.fulfill({ contentType: 'image/svg+xml', body: BADGE_IMAGE }))
  await page.route(ROUND_URL, (route) => {
    const round = new URL(route.request().url()).searchParams.get('r') ?? ''

    return route.fulfill({ json: { events: MATCHES_BY_ROUND[round] ?? null } })
  })
}
