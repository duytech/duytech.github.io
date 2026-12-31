import { useState } from 'react'
import { readStorage, writeStorage } from '../browserStorage.ts'
import { useText } from '../i18n.ts'
import { CurrentWeatherWidget } from './CurrentWeatherWidget.tsx'
import { ForecastTable } from './ForecastTable.tsx'
import { PlaceSearch } from './PlaceSearch.tsx'
import { useWeather } from './useWeather.ts'
import { parseStoredPlace, type Place } from './weather.ts'
import './WeatherPage.css'

const STORAGE_KEY = 'weatherPlace'

function storedPlace(): Place {
  const storedText = readStorage(STORAGE_KEY)

  return parseStoredPlace(storedText)
}

export function WeatherPage() {
  const text = useText()
  const [place, setPlace] = useState(storedPlace)
  const weather = useWeather(place)

  function choosePlace(chosenPlace: Place) {
    setPlace(chosenPlace)
    // The device's own location has no label and is never stored.
    if (chosenPlace.label !== undefined) {
      const placeText = JSON.stringify(chosenPlace)
      writeStorage(STORAGE_KEY, placeText)
    }
  }

  function retry() {
    // A new object makes useWeather load again.
    setPlace({ ...place })
  }

  return (
    <>
      <h1>{text.weather.title}</h1>
      <PlaceSearch onChoose={choosePlace} />
      <h2>{place.label ?? text.weather.myLocation}</h2>

      <div aria-live="polite">
        {!weather && <p className="loading">{text.weather.loading}</p>}
        {weather && !weather.forecast && (
          <div className="date-shortcuts">
            <span>{text.weather.loadFailed}</span>
            <button type="button" onClick={retry}>
              {text.weather.retry}
            </button>
          </div>
        )}
        {weather?.forecast && (
          <div className="salary-results">
            <CurrentWeatherWidget
              current={weather.forecast.current}
              todayRainChance={weather.forecast.daily.precipitation_probability_max[0]}
              airQuality={weather.airQuality}
            />
            <ForecastTable daily={weather.forecast.daily} />
          </div>
        )}
      </div>

      <p className="hint">
        {text.weather.credit} <a href="https://open-meteo.com/">Open-Meteo.com</a> (CC BY 4.0), CAMS
      </p>
    </>
  )
}
