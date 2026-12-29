export const FIRST_ROUND = 1
export const LAST_ROUND = 38

const FPT_CHANNEL_SEARCH_URL = 'https://www.youtube.com/@FPTBongDaOfficial/search'

export interface Scorer {
  player: string
  goals: number
  isOwnGoal: boolean
}

/** A match as TheSportsDB sends it, only the fields the page uses. The scorers come from the football data. */
export interface Match {
  idEvent: string
  /** The kick-off in UTC but without a "Z", e.g. "2026-12-26T12:30:00". */
  strTimestamp: string | null
  strHomeTeam: string
  strAwayTeam: string
  strHomeTeamBadge: string | null
  strAwayTeamBadge: string | null
  /** Null until the match starts. */
  intHomeScore: string | null
  intAwayScore: string | null
  /** "NS" before the match, "FT" after it. */
  strStatus: string | null
  /** "yes" or "no". */
  strPostponed: string | null
  /** The highlights on YouTube, usually from one of the two clubs. */
  strVideo: string | null
  /** Who scored for the home team, including own goals of the away team. */
  homeScorers?: Scorer[]
  awayScorers?: Scorer[]
}

export type MatchStatus = 'scheduled' | 'live' | 'finished' | 'postponed'

export function matchStatus(match: Match): MatchStatus {
  if (match.strPostponed === 'yes') {
    return 'postponed'
  }
  if (match.intHomeScore === null || match.intAwayScore === null) {
    return 'scheduled'
  }

  return match.strStatus === 'FT' ? 'finished' : 'live'
}

/** Undefined until the match is finished, or when it has no YouTube video. */
export function highlightsUrl(match: Match): string | undefined {
  const isFinished = matchStatus(match) === 'finished'
  const isYouTubeVideo = match.strVideo?.startsWith('https://www.youtube.com/')
  if (!isFinished || !isYouTubeVideo) {
    return undefined
  }

  return match.strVideo ?? undefined
}

/** Searches the FPT Bóng Đá channel, as a browser cannot read its videos. Undefined until the match is finished. */
export function vietnameseHighlightsSearchUrl(match: Match): string | undefined {
  if (matchStatus(match) !== 'finished') {
    return undefined
  }
  const searchText = `highlights ${match.strHomeTeam} - ${match.strAwayTeam}`
  const searchParameters = new URLSearchParams({ query: searchText })

  return `${FPT_CHANNEL_SEARCH_URL}?${searchParameters}`
}

/** Undefined when the kick-off is not known yet. */
export function kickoffDate(match: Match): Date | undefined {
  if (!match.strTimestamp) {
    return undefined
  }

  return new Date(`${match.strTimestamp}Z`)
}

/** In alphabetical order. */
export function teamNames(matches: Match[]): string[] {
  const homeTeams = matches.map((match) => match.strHomeTeam)
  const uniqueTeams = new Set(homeTeams)

  return [...uniqueTeams].toSorted()
}

export function matchesOfTeam(matches: Match[], team: string): Match[] {
  return matches.filter((match) => match.strHomeTeam === team || match.strAwayTeam === team)
}

/** Finds the scorers by the two teams, as each source has its own match ids. Both lists must be of the same season. */
export function addScorers(matches: Match[], matchesWithScorers: Match[]): Match[] {
  return matches.map((match) => {
    const sameMatch = matchesWithScorers.find(
      (candidate) => candidate.strHomeTeam === match.strHomeTeam && candidate.strAwayTeam === match.strAwayTeam,
    )

    return { ...match, homeScorers: sameMatch?.homeScorers, awayScorers: sameMatch?.awayScorers }
  })
}

/** Earliest first; matches without a kick-off come last. */
export function sortByKickoff(matches: Match[]): Match[] {
  function kickoffTime(match: Match): number {
    return kickoffDate(match)?.getTime() ?? Number.MAX_VALUE
  }

  return matches.toSorted((first, second) => kickoffTime(first) - kickoffTime(second))
}
