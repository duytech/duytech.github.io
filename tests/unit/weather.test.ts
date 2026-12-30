import { describe, expect, test } from 'vitest'
import {
  airQualityLevelFromFineDust,
  airQualityLevelFromIndex,
  DEFAULT_PLACE,
  feelsLikeLevelFromTemperature,
  humidityLevelFromPercent,
  parseStoredPlace,
  rainChanceLevelFromPercent,
  roundCoordinate,
  weatherConditionFromCode,
  windLevelFromSpeed,
} from '../../src/weather/weather'

test.each([
  [0, 'clear'],
  [2, 'partlyCloudy'],
  [3, 'overcast'],
  [48, 'fog'],
  [51, 'drizzle'],
  [65, 'rain'],
  [80, 'rain'],
  [75, 'snow'],
  [86, 'snow'],
  [95, 'thunderstorm'],
  [42, 'unknown'],
  [null, 'unknown'],
])('weather code %s is %s', (weatherCode, expectedCondition) => {
  const condition = weatherConditionFromCode(weatherCode)

  expect(condition).toBe(expectedCondition)
})

test.each([
  [0, 'good'],
  [50, 'good'],
  [51, 'moderate'],
  [100, 'moderate'],
  [101, 'sensitive'],
  [150, 'sensitive'],
  [151, 'unhealthy'],
  [200, 'unhealthy'],
  [201, 'veryUnhealthy'],
  [300, 'veryUnhealthy'],
  [301, 'hazardous'],
])('air quality index %s is %s', (airQualityIndex, expectedLevel) => {
  const level = airQualityLevelFromIndex(airQualityIndex)

  expect(level).toBe(expectedLevel)
})

test.each([
  [9, 'good'],
  [9.1, 'moderate'],
  [35.4, 'moderate'],
  [35.5, 'sensitive'],
  [55.4, 'sensitive'],
  [55.5, 'unhealthy'],
  [125.4, 'unhealthy'],
  [125.5, 'veryUnhealthy'],
  [225.4, 'veryUnhealthy'],
  [225.5, 'hazardous'],
])('PM2.5 of %s is %s', (fineDust, expectedLevel) => {
  const level = airQualityLevelFromFineDust(fineDust)

  expect(level).toBe(expectedLevel)
})

test.each([
  [0, 'calm'],
  [1, 'calm'],
  [1.1, 'light'],
  [19, 'light'],
  [19.1, 'moderate'],
  [38, 'moderate'],
  [38.1, 'strong'],
  [61, 'strong'],
  [61.1, 'veryStrong'],
])('wind speed %s is %s', (windSpeed, expectedLevel) => {
  const level = windLevelFromSpeed(windSpeed)

  expect(level).toBe(expectedLevel)
})

test.each([
  [30, 'dry'],
  [31, 'comfortable'],
  [60, 'comfortable'],
  [61, 'humid'],
  [80, 'humid'],
  [81, 'veryHumid'],
])('humidity %s is %s', (humidityPercent, expectedLevel) => {
  const level = humidityLevelFromPercent(humidityPercent)

  expect(level).toBe(expectedLevel)
})

test.each([
  [0, 'unlikely'],
  [30, 'unlikely'],
  [31, 'possible'],
  [60, 'possible'],
  [61, 'likely'],
  [80, 'likely'],
  [81, 'veryLikely'],
])('rain chance %s is %s', (rainChancePercent, expectedLevel) => {
  const level = rainChanceLevelFromPercent(rainChancePercent)

  expect(level).toBe(expectedLevel)
})

test.each([
  [-5, 'cold'],
  [15, 'cold'],
  [15.1, 'cool'],
  [22, 'cool'],
  [22.1, 'warm'],
  [29, 'warm'],
  [29.1, 'hot'],
  [35, 'hot'],
  [35.1, 'veryHot'],
])('feels-like temperature %s is %s', (apparentTemperature, expectedLevel) => {
  const level = feelsLikeLevelFromTemperature(apparentTemperature)

  expect(level).toBe(expectedLevel)
})

test.each([
  [10.776889, 10.78],
  [-33.868819, -33.87],
])('roundCoordinate keeps two decimals: %d is %d', (coordinate, expectedCoordinate) => {
  const roundedCoordinate = roundCoordinate(coordinate)

  expect(roundedCoordinate).toBe(expectedCoordinate)
})

describe('parseStoredPlace', () => {
  test('a stored place', () => {
    const place = { label: 'Đà Nẵng, Việt Nam', latitude: 16.07, longitude: 108.22 }
    const storedText = JSON.stringify(place)

    const parsedPlace = parseStoredPlace(storedText)

    expect(parsedPlace).toEqual(place)
  })

  test.each([null, '', 'not json', 'null', '{}', '{"label":"A","latitude":"16","longitude":108}'])(
    'falls back to the default for %s',
    (storedText) => {
      const place = parseStoredPlace(storedText)

      expect(place).toBe(DEFAULT_PLACE)
    },
  )
})
