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

/** True while the cream caption box is drawn under the game (canvas pixel 540, 1640, above its text). */
function captionIsShown(page: Page) {
  return page.locator('canvas').evaluate((element) => {
    const context = (element as HTMLCanvasElement).getContext('2d')!
    const [red, green, blue] = context.getImageData(540, 1640, 1, 1).data
    return red === 255 && green === 244 && blue === 230
  })
}

test.beforeEach(async ({ page }) => {
  await page.goto('/dario-game')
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
  // The bot reaches the flag after 16 seconds.
  await expect(page.getByRole('button', { name: 'Màn 2' })).toBeEnabled({ timeout: 30_000 })
  await expect(page.getByRole('button', { name: 'Màn 3' })).toBeDisabled()
})

test('captions are off until the visitor turns them on', async ({ page }) => {
  const checkbox = page.getByRole('checkbox', { name: 'Hiện dòng thuyết minh' })
  await expect(checkbox, 'the option is inside the closed settings dialog').toBeHidden()
  expect(await captionIsShown(page)).toBe(false)

  await page.getByRole('button', { name: 'Cài đặt' }).click()
  const dialog = page.getByRole('dialog', { name: 'Cài đặt' })
  await expect(checkbox).not.toBeChecked()
  await checkbox.check()
  await dialog.getByRole('button', { name: 'Đóng' }).click()
  await expect(dialog).toBeHidden()
  await expect.poll(() => captionIsShown(page)).toBe(true)

  await page.reload()
  await page.getByRole('button', { name: 'Cài đặt' }).click()
  await expect(checkbox, 'the choice is kept after a reload').toBeChecked()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect.poll(() => captionIsShown(page)).toBe(true)
})

test('unlocked levels are kept after a reload', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('dario-game-unlocked-level', '3'))
  await page.reload()
  await expect(page.getByRole('button', { name: 'Màn 3' })).toBeEnabled()
  await expect(page.getByText('Chơi xong màn 1 để mở khoá màn 2.')).toBeHidden()
})

test('the player name is kept after a reload', async ({ page }) => {
  await page.getByRole('button', { name: 'Cài đặt' }).click()
  await page.getByRole('textbox', { name: 'Tên người chơi' }).fill('Robo')
  await page.keyboard.press('Escape')

  await page.reload()
  await page.getByRole('button', { name: 'Cài đặt' }).click()
  await expect(page.getByRole('textbox', { name: 'Tên người chơi' })).toHaveValue('Robo')
})

test('visitor gets a shoot button', async ({ page }) => {
  await page.getByRole('button', { name: 'Tự chơi' }).click()
  await expect(page.getByRole('button', { name: 'Bắn' })).toBeVisible()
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
