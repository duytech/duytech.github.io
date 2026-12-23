import { describe, expect, test } from 'vitest'
import {
  airQualityLevelFromIndex,
  DEFAULT_PLACE,
  parseStoredPlace,
  roundCoordinate,
  weatherConditionFromCode,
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
])('weather code %s is %s', (weatherCode, condition) => {
  expect(weatherConditionFromCode(weatherCode)).toBe(condition)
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
])('air quality index %s is %s', (airQualityIndex, level) => {
  expect(airQualityLevelFromIndex(airQualityIndex)).toBe(level)
})

test('roundCoordinate keeps two decimals', () => {
  expect(roundCoordinate(10.776889)).toBe(10.78)
  expect(roundCoordinate(-33.868819)).toBe(-33.87)
})

describe('parseStoredPlace', () => {
  test('a stored place', () => {
    const place = { label: 'Đà Nẵng, Việt Nam', latitude: 16.07, longitude: 108.22 }
    expect(parseStoredPlace(JSON.stringify(place))).toEqual(place)
  })

  test.each([null, '', 'not json', 'null', '{}', '{"label":"A","latitude":"16","longitude":108}'])(
    'falls back to the default for %s',
    (storedText) => {
      expect(parseStoredPlace(storedText)).toBe(DEFAULT_PLACE)
    },
  )
})
