import { useEffect, useState } from 'react'
import { fetchFootballData, type FootballData } from './footballDataApi.ts'

/** Undefined while loading, and when the data could not be loaded. */
export function useFootballData(): FootballData | undefined {
  const [footballData, setFootballData] = useState<FootballData>()

  useEffect(() => {
    const abortController = new AbortController()

    async function loadFootballData() {
      try {
        const loadedData = await fetchFootballData(abortController.signal)
        setFootballData(loadedData)
      } catch {
        // footballData stays undefined: the page then works without the team selector
      }
    }

    void loadFootballData()

    return () => abortController.abort()
  }, [])

  return footballData
}
