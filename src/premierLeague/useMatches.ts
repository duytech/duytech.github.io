import { useEffect, useState } from 'react'
import type { Match } from './matches.ts'
import { fetchCurrentRound, fetchMatches, type SeasonRound } from './matchesApi.ts'

export interface RoundSelection {
  /** Undefined for the current round. */
  seasonRound?: SeasonRound
}

interface LoadedMatches {
  selection: RoundSelection
  /** Undefined when the current round could not be loaded. */
  seasonRound?: SeasonRound
  /** Undefined when the matches could not be loaded. */
  matches?: Match[]
}

/** Undefined while loading. Pass a new selection object to load again. */
export function useMatches(selection: RoundSelection): LoadedMatches | undefined {
  const [loadedMatches, setLoadedMatches] = useState<LoadedMatches>()

  useEffect(() => {
    const abortController = new AbortController()
    const { signal } = abortController

    async function loadMatches() {
      let seasonRound = selection.seasonRound
      let matches: Match[] | undefined
      try {
        seasonRound ??= await fetchCurrentRound(signal)
        matches = await fetchMatches(seasonRound, signal)
      } catch {
        // matches stays undefined, which the page shows as a failure
      }
      // Another round was chosen meanwhile.
      if (signal.aborted) {
        return
      }
      setLoadedMatches({ selection, seasonRound, matches })
    }

    void loadMatches()

    return () => abortController.abort()
  }, [selection])

  return loadedMatches?.selection === selection ? loadedMatches : undefined
}
