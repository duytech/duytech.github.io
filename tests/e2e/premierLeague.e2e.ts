import { expect, test, type Page } from '@playwright/test'
import { FOOTBALL_DATA_URL, mockMatches, NEXT_MATCH_URL, ROUND_URL, roundOfMatch } from './mockMatches'

test.use({ timezoneId: 'Asia/Ho_Chi_Minh' })

function matchRows(page: Page) {
  return page.locator('.match-table tbody tr')
}

function roundHeading(page: Page, round: number) {
  return page.getByRole('heading', { name: `Vòng ${round} (2026-2027)` })
}

test.beforeEach(async ({ page }) => {
  await mockMatches(page)
})

test('opens on the current round with kick-offs in the local time zone', async ({ page }) => {
  await page.goto('/premier-league')
  await expect(roundHeading(page, 17)).toBeVisible()
  await expect(matchRows(page)).toHaveCount(2)
  await expect(matchRows(page).first().locator('td')).toHaveText([
    '19:30 Thứ 7, 26/12',
    'Aston Villa',
    '–',
    'Leeds United',
  ])
  // 20:00 in the UK is already the next day in Vietnam.
  await expect(matchRows(page).last()).toContainText('27/12')
})

test('shows the team badges, and only the name when a team has none', async ({ page }) => {
  await page.goto('/premier-league')
  const homeBadge = matchRows(page).first().locator('img').first()
  await expect(homeBadge).toHaveAttribute('src', /\/villa\.png\/tiny$/)
  await expect(homeBadge).toHaveJSProperty('naturalWidth', 100)
  await expect(matchRows(page).first().locator('img')).toHaveCount(2)
  await expect(matchRows(page).last().locator('img')).toHaveCount(1)
})

test('the previous round shows the scores', async ({ page }) => {
  await page.goto('/premier-league')
  await page.getByRole('button', { name: 'Vòng trước' }).click()
  await expect(roundHeading(page, 16)).toBeVisible()
  await expect(matchRows(page)).toHaveCount(2)
  await expect(matchRows(page).last()).toContainText('2 – 1')

  await page.getByRole('button', { name: 'Vòng sau' }).click()
  await expect(roundHeading(page, 17)).toBeVisible()
})

test('a finished match links to its Vietnamese highlights, and to the English ones when it has a video', async ({ page }) => {
  await page.goto('/premier-league')
  await expect(roundHeading(page, 17)).toBeVisible()
  await expect(page.locator('.highlights-link')).toHaveCount(0)

  await page.getByRole('button', { name: 'Vòng trước' }).click()
  const englishLink = page.getByRole('link', { name: 'Video EN: Manchester United – Bournemouth' })
  await expect(englishLink).toHaveAttribute('href', 'https://www.youtube.com/watch?v=abc')
  await expect(englishLink).toHaveAttribute('target', '_blank')
  await expect(page.getByRole('link', { name: 'Video EN' })).toHaveCount(1)

  await expect(page.getByRole('link', { name: 'Video VI' })).toHaveCount(2)
  const vietnameseLink = page.getByRole('link', { name: 'Video VI: Chelsea – Aston Villa' })
  await expect(vietnameseLink).toHaveAttribute(
    'href',
    'https://www.youtube.com/@FPTBongDaOfficial/search?query=highlights+Chelsea+-+Aston+Villa',
  )
  await expect(vietnameseLink).toHaveAttribute('target', '_blank')
})

test('lists the scorers under their team, for a round and for a team', async ({ page }) => {
  await page.goto('/premier-league')
  await expect(roundHeading(page, 17)).toBeVisible()
  await expect(page.locator('.scorer-list')).toHaveCount(0)

  await page.getByRole('button', { name: 'Vòng trước' }).click()
  const chelseaMatch = matchRows(page).filter({ hasText: 'Chelsea' })
  const homeScorers = chelseaMatch.locator('td').nth(1).getByRole('listitem')
  const awayScorers = chelseaMatch.locator('td').nth(3).getByRole('listitem')
  await expect(homeScorers).toHaveText(['Palmer', 'Konsa (phản lưới)'])
  await expect(awayScorers).toHaveText(['Watkins'])

  await page.getByLabel('Đội', { exact: true }).selectOption('Aston Villa')
  await expect(page.getByRole('heading', { name: 'Aston Villa (2026-2027)' })).toBeVisible()
  await expect(homeScorers).toHaveText(['Palmer', 'Konsa (phản lưới)'])
  await expect(awayScorers).toHaveText(['Watkins'])
})

test('choosing a team shows only its matches, and all teams goes back to the same round', async ({ page }) => {
  await page.goto('/premier-league')
  await page.getByRole('button', { name: 'Vòng trước' }).click()
  await expect(roundHeading(page, 16)).toBeVisible()

  const teamSelect = page.getByLabel('Đội', { exact: true })
  await teamSelect.selectOption('Aston Villa')
  await expect(page.getByRole('heading', { name: 'Aston Villa (2026-2027)' })).toBeVisible()
  await expect(matchRows(page)).toHaveCount(2)
  await expect(matchRows(page).first()).toContainText('Chelsea')
  await expect(matchRows(page).last()).toContainText('Leeds United')
  await expect(page.getByRole('link', { name: 'Video VI: Chelsea – Aston Villa' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Vòng trước' })).toHaveCount(0)

  await teamSelect.selectOption('Tất cả các đội')
  await expect(roundHeading(page, 16)).toBeVisible()
})

test('without the football data only the team selector is missing', async ({ page }) => {
  await page.route(FOOTBALL_DATA_URL, (route) => route.fulfill({ status: 404 }))
  const footballDataResponse = page.waitForResponse(FOOTBALL_DATA_URL)
  await page.goto('/premier-league')
  await footballDataResponse
  await expect(matchRows(page)).toHaveCount(2)
  await expect(page.getByRole('combobox')).toHaveCount(0)
})

test('stops at the first round', async ({ page }) => {
  await page.route(NEXT_MATCH_URL, (route) => route.fulfill({ json: roundOfMatch(1) }))
  await page.goto('/premier-league')
  await expect(page.getByRole('button', { name: 'Vòng trước' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Vòng sau' })).toBeEnabled()
  await expect(page.getByText('Chưa có trận nào trong vòng này.')).toBeVisible()
})

test('shows the last round when the season is over', async ({ page }) => {
  await page.route(NEXT_MATCH_URL, (route) => route.fulfill({ json: { events: null } }))
  await page.goto('/premier-league')
  await expect(roundHeading(page, 38)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Vòng sau' })).toBeDisabled()
})

for (const failingUrl of [NEXT_MATCH_URL, ROUND_URL]) {
  test(`a failed request to ${failingUrl} can be tried again`, async ({ page }) => {
    await page.route(failingUrl, (route) => route.fulfill({ status: 429 }), { times: 1 })
    await page.goto('/premier-league')
    await expect(page.getByText('Không tải được lịch thi đấu.')).toBeVisible()
    await page.getByRole('button', { name: 'Thử lại' }).click()
    await expect(matchRows(page)).toHaveCount(2)
  })
}
