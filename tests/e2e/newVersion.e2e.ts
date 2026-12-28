import { expect, test } from '@playwright/test'

const noticeText = 'Trang web đã có bản mới.'

test('no notice while the page runs the latest version', async ({ page }) => {
  const versionCheck = page.waitForResponse((response) => response.request().resourceType() === 'fetch' && response.url().endsWith('4173/'))
  await page.goto('/day-counter')
  await versionCheck
  await expect(page.getByText(noticeText)).toBeHidden()
})

test.describe('after a deploy', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/day-counter')
    await page.route('http://localhost:4173/', (route) =>
      route.fulfill({ contentType: 'text/html', body: '<script src="/assets/index-NewBuild.js"></script>' }),
    )
    // Coming back to the tab checks again.
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await expect(page.getByText(noticeText)).toBeVisible()
  })

  test('the notice fits the bottom right corner and reloads the page', async ({ page }) => {
    const noticeBox = (await page.locator('.new-version-notice').boundingBox())!
    const screen = page.viewportSize()!
    expect(noticeBox.x).toBeGreaterThanOrEqual(0)
    expect(noticeBox.x + noticeBox.width).toBe(screen.width - 16)
    expect(noticeBox.y + noticeBox.height).toBe(screen.height - 16)

    await page.unroute('http://localhost:4173/')
    const pageReload = page.waitForEvent('load')
    await page.getByRole('button', { name: 'Tải lại' }).click()
    await pageReload
    await expect(page.locator('h1')).toBeVisible()
    await expect(page.getByText(noticeText)).toBeHidden()
  })

  test('the notice can be closed', async ({ page }) => {
    await page.getByRole('button', { name: 'Để sau' }).click()
    await expect(page.getByText(noticeText)).toBeHidden()
  })
})
