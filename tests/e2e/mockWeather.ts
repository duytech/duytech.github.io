import type { Page } from '@playwright/test'

export const FORECAST_URL = 'https://api.open-meteo.com/**'
export const AIR_QUALITY_URL = 'https://air-quality-api.open-meteo.com/**'
export const PLACE_SEARCH_URL = 'https://geocoding-api.open-meteo.com/**'

export const FORECAST = {
  current: {
    temperature_2m: 29.3,
    apparent_temperature: 33.4,
    relative_humidity_2m: 66,
    wind_speed_10m: 6.2,
    weather_code: 3,
    is_day: 1,
  },
  daily: {
    time: ['2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29'],
    weather_code: [51, 51, 80, 95, 1, 2, 3],
    temperature_2m_max: [34.3, 35, 34.6, 34, 32.1, 32.3, 33.3],
    temperature_2m_min: [24, 25.2, 25.8, 24.6, 23.2, 21, 22.8],
    precipitation_probability_max: [42, 19, 98, 86, 15, 2, null],
  },
}

/** Answers every Open-Meteo request, so the tests never need the network. */
export async function mockWeather(page: Page) {
  await page.route(FORECAST_URL, (route) => route.fulfill({ json: FORECAST }))
  await page.route(AIR_QUALITY_URL, (route) => route.fulfill({ json: { current: { pm2_5: 48.2, us_aqi: 133 } } }))
  await page.route(PLACE_SEARCH_URL, (route) =>
    route.fulfill({
      json: {
        results: [
          { name: 'Đà Nẵng', admin1: 'Đà Nẵng', country: 'Việt Nam', latitude: 16.06778, longitude: 108.22083 },
          { name: 'Đa Năng', admin1: 'Quang Tri', country: 'Việt Nam', latitude: 17.7858, longitude: 105.91417 },
        ],
      },
    }),
  )
}
