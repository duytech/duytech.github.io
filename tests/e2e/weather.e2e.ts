import { expect, test, type Page } from '@playwright/test'
import { AIR_QUALITY_URL, FORECAST, FORECAST_URL, mockWeather, PLACE_SEARCH_URL } from './mockWeather'

function currentValue(page: Page, label: string) {
  return page.locator('.weather-metric').filter({ hasText: label }).locator('dd')
}

function currentTemperature(page: Page) {
  return page.locator('.weather-temperature')
}

async function searchDaNang(page: Page) {
  await page.getByLabel('Tìm thành phố').fill('Da Nang')
  await page.getByRole('button', { name: 'Tìm', exact: true }).click()
}

test.beforeEach(async ({ page }) => {
  await mockWeather(page)
})

test('shows Ho Chi Minh City first', async ({ page }) => {
  await page.goto('/weather')
  await expect(page.getByRole('heading', { name: 'TP. Hồ Chí Minh, Việt Nam' })).toBeVisible()
  await expect(currentTemperature(page)).toHaveText('29,3 °C')
  await expect(page.locator('.weather-widget')).toContainText('U ám')
  await expect(page.locator('.weather-icon')).toHaveText('☁️')
  await expect(currentValue(page, 'Độ ẩm')).toHaveText('66 % · Ẩm')
  await expect(currentValue(page, 'Khả năng mưa hôm nay')).toHaveText('42 % · Có thể mưa')
  await expect(currentValue(page, 'Gió')).toHaveText('6,2 km/h · Gió nhẹ')
  await expect(page.getByText('Cảm giác như')).toHaveText('Cảm giác như 33,4 °C · Nóng')
  await expect(currentValue(page, 'PM2.5')).toHaveText('48,2 µg/m³ Kém')
  await expect(currentValue(page, 'AQI (chuẩn Mỹ)')).toHaveText('133 Kém')

  const forecastRows = page.locator('table.schedule tbody tr')
  await expect(forecastRows).toHaveCount(7)
  await expect(forecastRows.first()).toContainText('23/12')
  await expect(forecastRows.last().locator('td').last()).toHaveText('Không có dữ liệu')
})

test('shows a spinner until the forecast arrives', async ({ page }) => {
  const forecastRelease = Promise.withResolvers<void>()
  await page.route(FORECAST_URL, async (route) => {
    await forecastRelease.promise
    await route.fulfill({ json: FORECAST })
  })
  await page.goto('/weather')
  const loadingLine = page.locator('.loading')
  await expect(loadingLine).toHaveText('Đang tải thời tiết…')

  forecastRelease.resolve()
  await expect(currentTemperature(page)).toHaveText('29,3 °C')
  await expect(loadingLine).toHaveCount(0)
})

test('a clear night shows the moon', async ({ page }) => {
  await page.route(FORECAST_URL, async (route) => {
    const clearNight = { ...FORECAST, current: { ...FORECAST.current, weather_code: 0, is_day: 0 } }
    await route.fulfill({ json: clearNight })
  })
  await page.goto('/weather')
  await expect(page.locator('.weather-icon')).toHaveText('🌙')
})

test('a missing wind speed has no description', async ({ page }) => {
  await page.route(FORECAST_URL, async (route) => {
    const withoutWind = { ...FORECAST, current: { ...FORECAST.current, wind_speed_10m: null } }
    await route.fulfill({ json: withoutWind })
  })
  await page.goto('/weather')
  await expect(currentValue(page, 'Gió')).toHaveText('Không có dữ liệu')
})

test('the chosen city is loaded and remembered', async ({ page }) => {
  await page.goto('/weather')
  await searchDaNang(page)
  const forecastRequest = page.waitForRequest((request) => request.url().includes('latitude=16.06778'))
  await page.getByRole('button', { name: 'Đà Nẵng, Việt Nam', exact: true }).click()
  await forecastRequest
  await expect(page.getByRole('heading', { name: 'Đà Nẵng, Việt Nam' })).toBeVisible()
  await expect(page.getByRole('group', { name: 'Chọn địa điểm' })).toHaveCount(0)

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Đà Nẵng, Việt Nam' })).toBeVisible()
})

test('says when no city matches and when the search fails', async ({ page }) => {
  await page.goto('/weather')
  await page.route(PLACE_SEARCH_URL, (route) => route.fulfill({ json: {} }))
  await searchDaNang(page)
  await expect(page.getByText('Không tìm thấy địa điểm nào.')).toBeVisible()

  await page.route(PLACE_SEARCH_URL, (route) => route.abort())
  await searchDaNang(page)
  await expect(page.getByText('Không tìm được, vui lòng thử lại.')).toBeVisible()
})

test('a failed forecast can be tried again', async ({ page }) => {
  await page.route(FORECAST_URL, (route) => route.fulfill({ status: 500 }), { times: 1 })
  await page.goto('/weather')
  await expect(page.getByText('Không tải được thời tiết.')).toBeVisible()
  await page.getByRole('button', { name: 'Thử lại' }).click()
  await expect(currentTemperature(page)).toHaveText('29,3 °C')
})

test('the forecast still shows without air quality', async ({ page }) => {
  await page.route(AIR_QUALITY_URL, (route) => route.abort())
  await page.goto('/weather')
  await expect(currentTemperature(page)).toHaveText('29,3 °C')
  await expect(currentValue(page, 'PM2.5')).toHaveText('Không có dữ liệu')
  await expect(currentValue(page, 'AQI (chuẩn Mỹ)')).toHaveText('Không có dữ liệu')
})

test('my location is rounded before it is sent, and not stored', async ({ page, context }) => {
  await context.grantPermissions(['geolocation'])
  await context.setGeolocation({ latitude: 21.028511, longitude: 105.804817 })
  await page.goto('/weather')
  const forecastRequest = page.waitForRequest((request) => request.url().includes('latitude=21.03&longitude=105.8&'))
  await page.getByRole('button', { name: 'Vị trí của tôi' }).click()
  await forecastRequest
  await expect(page.getByRole('heading', { name: 'Vị trí của tôi' })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('weatherPlace'))).toBeNull()
})

test('says when the location is not allowed', async ({ page, context }) => {
  await context.clearPermissions()
  await page.goto('/weather')
  await page.getByRole('button', { name: 'Vị trí của tôi' }).click()
  await expect(page.getByText('Bạn chưa cho phép trang này dùng vị trí.')).toBeVisible()
  await expect(currentTemperature(page)).toHaveText('29,3 °C')
})
