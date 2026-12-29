import { expect, test, type Page } from '@playwright/test'
import { mockMatches } from './mockMatches'
import { mockWeather } from './mockWeather'

async function expectNoHorizontalScroll(page: Page) {
  // Compare against the device width, not innerWidth: mobile browsers widen the layout viewport to fit overflowing content.
  const screenWidth = page.viewportSize()!.width
  const contentWidth = await page.evaluate(() => document.documentElement.scrollWidth)
  expect(contentWidth, 'page is wider than the screen').toBeLessThanOrEqual(screenWidth)
}

for (const path of ['/', '/salary-calculator', '/loan-calculator', '/cagr-calculator', '/day-counter', '/dario-game', '/zombie-game', '/spot-the-bug', '/spot-the-bug/order-service', '/spot-the-bug/report-worker', '/spot-the-bug/email-worker', '/spot-the-bug/photo-importer', '/spot-the-bug/shop-api', '/spot-the-bug/money-transfer', '/spot-the-bug/payment-events', '/spot-the-bug/product-search', '/spot-the-bug/checkout-form', '/spot-the-bug/chat-room', '/spot-the-bug/appointment-booking', '/spot-the-bug/micro-frontend', '/spot-the-bug/order-board', '/spot-the-bug/flash-sale-design', '/spot-the-bug/chat-design', '/coding-fundamental', '/coding-fundamental/boxing-unboxing', '/coding-advanced', '/coding-advanced/process-thread', '/coding-advanced/task', '/coding-advanced/concurrency-parallelism-async', '/coding-advanced/sql-server']) {
  test(`${path} fits the screen`, async ({ page }) => {
    await page.goto(path)
    await expect(page.locator('h1')).toBeVisible()
    await expectNoHorizontalScroll(page)
  })
}

test('/coding-advanced/os-and-dotnet-runtime fits the screen', async ({ page }) => {
  await page.goto('/coding-advanced/os-and-dotnet-runtime')
  await expect(page.locator('.runtime-layers')).toBeVisible()
  await expectNoHorizontalScroll(page)
})

test('/coding-advanced/multithreading fits the screen', async ({ page }) => {
  await page.goto('/coding-advanced/multithreading')
  await expect(page.locator('.walkthrough')).toHaveCount(2)
  await expectNoHorizontalScroll(page)
})

test('/dario-game never gets wider than the screen while the game loads', async ({ page }) => {
  await page.addInitScript(() => {
    const contentWidths: number[] = []
    Object.assign(window, { contentWidths })
    const domObserver = new MutationObserver(() => contentWidths.push(document.documentElement.scrollWidth))
    domObserver.observe(document, { childList: true, subtree: true })
  })
  await page.goto('/dario-game')
  // Phaser adds this box for the settings panel at its full 1080px and shrinks it later.
  await expect(page.locator('.settings-controls')).toBeAttached()
  const contentWidths = await page.evaluate<number[]>('contentWidths')
  expect(contentWidths.length, 'the page was measured').toBeGreaterThan(0)
  const widestContent = Math.max(...contentWidths)
  expect(widestContent, 'page was wider than the screen').toBeLessThanOrEqual(page.viewportSize()!.width)
})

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

  await page.getByLabel('Đội', { exact: true }).selectOption('Manchester United')
  await expect(page.getByRole('heading', { name: 'Manchester United (2026-2027)' })).toBeVisible()
  await expectMatchTableFits(page)
})
