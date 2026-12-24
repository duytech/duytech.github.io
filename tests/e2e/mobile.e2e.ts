import { expect, test, type Page } from '@playwright/test'
import { mockMatches } from './mockMatches'
import { mockWeather } from './mockWeather'

async function expectNoHorizontalScroll(page: Page) {
  // Compare against the device width, not innerWidth: mobile browsers widen the layout viewport to fit overflowing content.
  const screenWidth = page.viewportSize()!.width
  const contentWidth = await page.evaluate(() => document.documentElement.scrollWidth)
  expect(contentWidth, 'page is wider than the screen').toBeLessThanOrEqual(screenWidth)
}

for (const path of ['/', '/salary-calculator', '/loan-calculator', '/cagr-calculator', '/day-counter', '/dario-game']) {
  test(`${path} fits the screen`, async ({ page }) => {
    await page.goto(path)
    await expect(page.locator('h1')).toBeVisible()
    await expectNoHorizontalScroll(page)
  })
}

test('loan schedule scrolls inside its box, not the whole page', async ({ page }) => {
  await page.goto('/loan-calculator')
  await page.getByLabel('Số tiền vay (VNĐ)').fill('5000000000')
  await page.getByLabel('Lãi suất (%/năm)').fill('10')
  await page.getByLabel('Thời gian vay (tháng)').fill('240')

  const scrollBox = page.locator('.table-scroll')
  await expect(scrollBox).toBeVisible()
  await expectNoHorizontalScroll(page)
  const boxWidths = await scrollBox.evaluate((element) => ({ content: element.scrollWidth, visible: element.clientWidth }))
  expect(boxWidths.content, 'schedule table should be wider than the screen and scroll').toBeGreaterThan(boxWidths.visible)
})

test('salary results fit the screen with a very large salary', async ({ page }) => {
  await page.goto('/salary-calculator')
  await page.getByLabel('Lương Gross (VNĐ/tháng)').fill('999999999999')
  await expect(page.locator('.salary-results')).toBeVisible()
  await expectNoHorizontalScroll(page)
})

test('/weather fits the screen with the forecast and search results', async ({ page }) => {
  await mockWeather(page)
  await page.goto('/weather')
  await expect(page.locator('table.schedule')).toBeVisible()
  await page.getByLabel('Tìm thành phố').fill('Da Nang')
  await page.getByRole('button', { name: 'Tìm', exact: true }).click()
  await expect(page.getByRole('group', { name: 'Chọn địa điểm' })).toBeVisible()
  await expectNoHorizontalScroll(page)
})

async function expectMatchTableFits(page: Page) {
  await expectNoHorizontalScroll(page)
  const boxWidths = await page.locator('.table-scroll').evaluate((element) => ({ content: element.scrollWidth, visible: element.clientWidth }))
  expect(boxWidths.content, 'the score should be visible without scrolling').toBeLessThanOrEqual(boxWidths.visible)
}

test('/premier-league fits the screen with a round of matches', async ({ page }) => {
  await mockMatches(page)
  await page.goto('/premier-league')
  await expect(page.locator('.match-table')).toBeVisible()
  await expectMatchTableFits(page)

  await page.getByRole('button', { name: 'Vòng trước' }).click()
  await expect(page.locator('.highlights-link')).toHaveCount(3)
  await expectMatchTableFits(page)
})
