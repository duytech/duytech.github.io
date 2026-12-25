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

/** Each limit is the highest value of its level; anything above them all is the highest level. */
function levelFromLimits<Level>(value: number, limits: [Level, number][], highestLevel: Level): Level {
  for (const [level, highestValue] of limits) {
    if (value <= highestValue) {
      return level
    }
  }

  return highestLevel
}

export type AirQualityLevel = 'good' | 'moderate' | 'sensitive' | 'unhealthy' | 'veryUnhealthy' | 'hazardous'

// US air quality index.
const AIR_QUALITY_LIMITS: [AirQualityLevel, number][] = [
  ['good', 50],
  ['moderate', 100],
  ['sensitive', 150],
  ['unhealthy', 200],
  ['veryUnhealthy', 300],
]

export function airQualityLevelFromIndex(airQualityIndex: number): AirQualityLevel {
  return levelFromLimits(airQualityIndex, AIR_QUALITY_LIMITS, 'hazardous')
}

// µg/m³, from the 2024 US air quality index, which rates the average over 24 hours.
const FINE_DUST_LIMITS: [AirQualityLevel, number][] = [
  ['good', 9],
  ['moderate', 35.4],
  ['sensitive', 55.4],
  ['unhealthy', 125.4],
  ['veryUnhealthy', 225.4],
]

export function airQualityLevelFromFineDust(fineDust: number): AirQualityLevel {
  return levelFromLimits(fineDust, FINE_DUST_LIMITS, 'hazardous')
}

export type WindLevel = 'calm' | 'light' | 'moderate' | 'strong' | 'veryStrong'

// km/h, grouped from the Beaufort scale: 0, 1-3, 4-5, 6-7, then 8 and up.
const WIND_LIMITS: [WindLevel, number][] = [
  ['calm', 1],
  ['light', 19],
  ['moderate', 38],
  ['strong', 61],
]

export function windLevelFromSpeed(windSpeed: number): WindLevel {
  return levelFromLimits(windSpeed, WIND_LIMITS, 'veryStrong')
}

export type HumidityLevel = 'dry' | 'comfortable' | 'humid' | 'veryHumid'

// No official scale exists for these and the levels below.
const HUMIDITY_LIMITS: [HumidityLevel, number][] = [
  ['dry', 30],
  ['comfortable', 60],
  ['humid', 80],
]

export function humidityLevelFromPercent(humidityPercent: number): HumidityLevel {
  return levelFromLimits(humidityPercent, HUMIDITY_LIMITS, 'veryHumid')
}

export type RainChanceLevel = 'unlikely' | 'possible' | 'likely' | 'veryLikely'

const RAIN_CHANCE_LIMITS: [RainChanceLevel, number][] = [
  ['unlikely', 30],
  ['possible', 60],
  ['likely', 80],
]

export function rainChanceLevelFromPercent(rainChancePercent: number): RainChanceLevel {
  return levelFromLimits(rainChancePercent, RAIN_CHANCE_LIMITS, 'veryLikely')
}

export type FeelsLikeLevel = 'cold' | 'cool' | 'warm' | 'hot' | 'veryHot'

// °C
const FEELS_LIKE_LIMITS: [FeelsLikeLevel, number][] = [
  ['cold', 15],
  ['cool', 22],
  ['warm', 29],
  ['hot', 35],
]

export function feelsLikeLevelFromTemperature(apparentTemperature: number): FeelsLikeLevel {
  return levelFromLimits(apparentTemperature, FEELS_LIKE_LIMITS, 'veryHot')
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
