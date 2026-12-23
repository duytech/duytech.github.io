import { useEffect, useState } from 'react'
import type { Place } from './weather.ts'
import { fetchAirQuality, fetchForecast, type AirQuality, type Forecast } from './weatherApi.ts'

interface LoadedWeather {
  place: Place
  /** Undefined when the forecast could not be loaded. */
  forecast?: Forecast
  /** Undefined when only the air quality could not be loaded. */
  airQuality?: AirQuality
}

/** Undefined while loading. Pass a new place object to load again. */
export function useWeather(place: Place): LoadedWeather | undefined {
  const [loadedWeather, setLoadedWeather] = useState<LoadedWeather>()

  useEffect(() => {
    const abortController = new AbortController()
    const { signal } = abortController

    async function loadWeather() {
      const [forecastOutcome, airQualityOutcome] = await Promise.allSettled([
        fetchForecast(place, signal),
        fetchAirQuality(place, signal),
      ])
      // Another place was chosen meanwhile.
      if (signal.aborted) {
        return
      }
      const forecast = forecastOutcome.status === 'fulfilled' ? forecastOutcome.value : undefined
      const airQuality = airQualityOutcome.status === 'fulfilled' ? airQualityOutcome.value : undefined
      setLoadedWeather({ place, forecast, airQuality })
    }

    void loadWeather()

    return () => abortController.abort()
  }, [place])

  return loadedWeather?.place === place ? loadedWeather : undefined
}
