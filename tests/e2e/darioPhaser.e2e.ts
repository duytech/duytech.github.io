import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

const canvas = (page: Page) => page.locator('.phaser-host canvas')

function pixelIs(page: Page, x: number, y: number, [red, green, blue]: number[]) {
  return canvas(page).evaluate(
    (element, [pixelX, pixelY, expectedRed, expectedGreen, expectedBlue]) => {
      const context = (element as HTMLCanvasElement).getContext('2d')!
      const [actualRed, actualGreen, actualBlue] = context.getImageData(pixelX, pixelY, 1, 1).data
      return actualRed === expectedRed && actualGreen === expectedGreen && actualBlue === expectedBlue
    },
    [x, y, red, green, blue],
  )
}

/** True while the robot's teal body is at its start position (canvas pixel 220, 1285). */
const robotIsAtStart = (page: Page) => pixelIs(page, 220, 1285, [46, 196, 182])

/** True while the cream caption box is drawn under the game (canvas pixel 540, 1640, above its text). */
const captionIsShown = (page: Page) => pixelIs(page, 540, 1640, [255, 244, 230])

test.beforeEach(async ({ page }) => {
  await page.goto('/dario-phaser')
  await expect(canvas(page)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Tự chơi' })).toBeEnabled()
})

test('the bot plays by itself', async ({ page }) => {
  await expect.poll(() => robotIsAtStart(page)).toBe(false)
})

test('levels 2 and 3 are locked until the one before is finished', async ({ page }) => {
  await expect(page.getByRole('button', { name: 'Màn 2' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Màn 3' })).toBeDisabled()
  await expect(page.getByText('Chơi xong màn 1 để mở khoá màn 2.')).toBeVisible()
})

test('the bot finishing level 1 unlocks level 2', async ({ page }) => {
  test.setTimeout(40_000)
  await expect(page.getByRole('button', { name: 'Màn 2' })).toBeEnabled({ timeout: 30_000 })
  await expect(page.getByRole('button', { name: 'Màn 3' })).toBeDisabled()
})

test('captions are off until the visitor turns them on', async ({ page }) => {
  expect(await captionIsShown(page)).toBe(false)
  await page.getByRole('button', { name: 'Cài đặt' }).click()
  await page.getByRole('checkbox', { name: 'Hiện dòng thuyết minh' }).check()
  await page.keyboard.press('Escape')
  await expect.poll(() => captionIsShown(page)).toBe(true)
})

test('visitor moves the robot with the keyboard', async ({ page }) => {
  await page.getByRole('button', { name: 'Tự chơi' }).click()
  await expect(canvas(page)).toBeFocused()
  await page.waitForTimeout(500)
  expect(await robotIsAtStart(page), 'robot waits for input').toBe(true)
  await page.keyboard.down('ArrowRight')
  await expect.poll(() => robotIsAtStart(page)).toBe(false)
})

test('visitor moves the robot with the touch buttons', async ({ page }) => {
  await page.getByRole('button', { name: 'Tự chơi' }).click()
  await page.getByRole('button', { name: 'Sang phải' }).hover()
  await page.waitForTimeout(300)
  expect(await robotIsAtStart(page)).toBe(true)
  await page.mouse.down()
  await expect.poll(() => robotIsAtStart(page)).toBe(false)
  await page.mouse.up()
})

test('records a clip that can be downloaded', async ({ page }) => {
  await page.getByRole('button', { name: 'Quay clip' }).click()
  await expect(page.getByRole('button', { name: 'Tự chơi' })).toBeDisabled()
  await page.waitForTimeout(2000)
  await page.getByRole('button', { name: 'Dừng và lưu clip' }).click()

  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Tải clip' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/^dario-game\.(mp4|webm)$/)
  expect((await readFile(await download.path())).length).toBeGreaterThan(10_000)
})
