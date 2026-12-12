import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

/** True while the robot's teal body is at its start position (canvas pixel 205, 1271). */
function robotIsAtStart(page: Page) {
  return page.locator('canvas').evaluate((element) => {
    const context = (element as HTMLCanvasElement).getContext('2d')!
    const [red, green, blue] = context.getImageData(205, 1271, 1, 1).data
    return red === 46 && green === 196 && blue === 182
  })
}

test.beforeEach(async ({ page }) => {
  await page.goto('/dario-game')
})

test('the bot plays by itself', async ({ page }) => {
  await expect.poll(() => robotIsAtStart(page)).toBe(false)
})

test('level 2 is locked until the visitor finishes level 1', async ({ page }) => {
  await expect(page.getByRole('button', { name: 'Màn 2' })).toBeDisabled()
  await expect(page.getByText('Tự chơi xong màn 1 để mở khoá màn 2.')).toBeVisible()
})

test('visitor moves the robot with the keyboard', async ({ page }) => {
  await page.getByRole('button', { name: 'Tự chơi' }).click()
  await expect(page.locator('canvas')).toBeFocused()
  await page.waitForTimeout(500)
  expect(await robotIsAtStart(page), 'robot waits for input').toBe(true)
  await page.keyboard.down('ArrowRight')
  await expect.poll(() => robotIsAtStart(page)).toBe(false)
})

test('visitor moves the robot with the touch buttons', async ({ page }) => {
  await page.getByRole('button', { name: 'Tự chơi' }).click()
  await page.getByRole('button', { name: 'Sang phải' }).hover()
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
