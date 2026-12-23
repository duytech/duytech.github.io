import { fetchJson } from '../apiUtils.ts'
import type { Lang } from '../i18n.ts'
import type { Place } from './weather.ts'

// The API sends null where it has no value.
type Measurement = number | null

export interface CurrentWeather {
  temperature_2m: Measurement
  apparent_temperature: Measurement
  relative_humidity_2m: Measurement
  wind_speed_10m: Measurement
  weather_code: Measurement
  /** 1 by day, 0 at night. */
  is_day: Measurement
}

/** One entry per day in each list. */
export interface DailyForecast {
  /** YYYY-MM-DD in the place's own time zone. */
  time: string[]
  weather_code: Measurement[]
  temperature_2m_max: Measurement[]
  temperature_2m_min: Measurement[]
  precipitation_probability_max: Measurement[]
}

export interface Forecast {
  current: CurrentWeather
  daily: DailyForecast
}

export interface AirQuality {
  pm2_5: Measurement
  us_aqi: Measurement
}

interface PlaceSearchResult {
  name: string
  admin1?: string
  country?: string
  latitude: number
  longitude: number
}

function toPlace({ name, admin1, country, latitude, longitude }: PlaceSearchResult): Place {
  const labelParts = [name, admin1, country].filter(Boolean)
  // A big city is often also the name of its province.
  const uniqueLabelParts = new Set(labelParts)
  const label = [...uniqueLabelParts].join(', ')

  return { label, latitude, longitude }
}

export async function searchPlaces(name: string, lang: Lang): Promise<Place[]> {
  const parameters = { name, language: lang, count: '6' }
  // The API leaves `results` out when nothing matches.
  const body = await fetchJson<{ results?: PlaceSearchResult[] }>(
    'https://geocoding-api.open-meteo.com/v1/search',
    parameters,
  )
  const results = body.results ?? []

  return results.map(toPlace)
}

export function fetchForecast(place: Place, signal: AbortSignal): Promise<Forecast> {
  const parameters = {
    latitude: String(place.latitude),
    longitude: String(place.longitude),
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    timezone: 'auto',
  }

  return fetchJson('https://api.open-meteo.com/v1/forecast', parameters, signal)
}

export async function fetchAirQuality(place: Place, signal: AbortSignal): Promise<AirQuality> {
  const parameters = {
    latitude: String(place.latitude),
    longitude: String(place.longitude),
    current: 'pm2_5,us_aqi',
  }
  const body = await fetchJson<{ current: AirQuality }>(
    'https://air-quality-api.open-meteo.com/v1/air-quality',
    parameters,
    signal,
  )

  return body.current
}
