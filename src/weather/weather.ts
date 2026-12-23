export interface Place {
  /** E.g. "Đà Nẵng, Việt Nam". Undefined for the device's own location. */
  label?: string
  latitude: number
  longitude: number
}

export const DEFAULT_PLACE: Place = { label: 'TP. Hồ Chí Minh, Việt Nam', latitude: 10.82, longitude: 106.63 }

export type WeatherCondition =
  | 'clear'
  | 'partlyCloudy'
  | 'overcast'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'thunderstorm'
  | 'unknown'

// WMO weather codes used by Open-Meteo: https://open-meteo.com/en/docs
const CONDITION_CODES: [WeatherCondition, number[]][] = [
  ['clear', [0, 1]],
  ['partlyCloudy', [2]],
  ['overcast', [3]],
  ['fog', [45, 48]],
  ['drizzle', [51, 53, 55, 56, 57]],
  ['rain', [61, 63, 65, 66, 67, 80, 81, 82]],
  ['snow', [71, 73, 75, 77, 85, 86]],
  ['thunderstorm', [95, 96, 99]],
]

export function weatherConditionFromCode(weatherCode: number | null): WeatherCondition {
  for (const [condition, codes] of CONDITION_CODES) {
    if (weatherCode !== null && codes.includes(weatherCode)) {
      return condition
    }
  }

  return 'unknown'
}

export type AirQualityLevel = 'good' | 'moderate' | 'sensitive' | 'unhealthy' | 'veryUnhealthy' | 'hazardous'

// The highest US air quality index of each level; anything above is hazardous.
const AIR_QUALITY_LIMITS: [AirQualityLevel, number][] = [
  ['good', 50],
  ['moderate', 100],
  ['sensitive', 150],
  ['unhealthy', 200],
  ['veryUnhealthy', 300],
]

export function airQualityLevelFromIndex(airQualityIndex: number): AirQualityLevel {
  for (const [level, highestIndex] of AIR_QUALITY_LIMITS) {
    if (airQualityIndex <= highestIndex) {
      return level
    }
  }

  return 'hazardous'
}

/** Two decimals, about 1 km, so the exact device location is never sent. */
export function roundCoordinate(degrees: number): number {
  return Math.round(degrees * 100) / 100
}

/** Reads a place saved as JSON; falls back to the default when nothing valid is stored. */
export function parseStoredPlace(storedText: string | null): Place {
  if (storedText === null) {
    return DEFAULT_PLACE
  }
  try {
    const { label, latitude, longitude } = JSON.parse(storedText)
    const hasCoordinates = Number.isFinite(latitude) && Number.isFinite(longitude)
    if (typeof label === 'string' && hasCoordinates) {
      return { label, latitude, longitude }
    }
  } catch {
    // ignore: not valid JSON
  }

  return DEFAULT_PLACE
}
