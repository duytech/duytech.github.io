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

/** Clicks a canvas pixel of the 1080 × 1920 game screen. */
async function clickGame(page: Page, x: number, y: number) {
  await canvas(page).scrollIntoViewIfNeeded()
  const box = (await canvas(page).boundingBox())!
  const scale = box.width / 1080
  // By position, so it also reaches the HTML controls over the canvas.
  await page.mouse.click(box.x + x * scale, box.y + y * scale)
}

const clickSoundIcon = (page: Page) => clickGame(page, 96, 252)
const clickSettingsIcon = (page: Page) => clickGame(page, 984, 252)
const clickModeButton = (page: Page) => clickGame(page, 200, 1840)
const clickPauseButton = (page: Page) => clickGame(page, 540, 1840)
const clickRecordButton = (page: Page) => clickGame(page, 880, 1840)
const gamePicture = (page: Page) => canvas(page).evaluate((element) => (element as HTMLCanvasElement).toDataURL())
const settingsPanel = (page: Page) => page.getByRole('dialog', { name: 'Cài đặt' })

/** True while the cream settings panel is drawn (canvas pixel 540, 630, above its title). */
const panelIsShown = (page: Page) => pixelIs(page, 540, 630, [255, 244, 230])

test.beforeEach(async ({ page }) => {
  await page.goto('/dario-game')
  await expect(canvas(page)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Tự chơi' })).toBeEnabled()
})

test('the bot plays by itself', async ({ page }) => {
  await expect.poll(() => robotIsAtStart(page)).toBe(false)
})

test('levels 2 and 3 are locked until the one before is finished', async ({ page }) => {
  await expect(page.getByRole('button', { name: 'Màn 2' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Màn 3' })).toBeDisabled()
  await clickGame(page, 540, 1562)
  await expect(page.getByRole('button', { name: 'Màn 1' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('Chơi xong màn 1 để mở khoá màn 2.')).toBeVisible()
})

test('the bot finishing level 1 unlocks level 2', async ({ page }) => {
  test.setTimeout(40_000)
  await expect(page.getByRole('button', { name: 'Màn 2' })).toBeEnabled({ timeout: 30_000 })
  await expect(page.getByRole('button', { name: 'Màn 3' })).toBeDisabled()
  await clickGame(page, 540, 1562)
  await expect(page.getByRole('button', { name: 'Màn 2' })).toHaveAttribute('aria-pressed', 'true')
})

test('captions are off until the visitor turns them on', async ({ page }) => {
  expect(await captionIsShown(page)).toBe(false)
  await clickSettingsIcon(page)
  await expect.poll(() => panelIsShown(page)).toBe(true)
  await clickGame(page, 400, 1046)
  await expect(page.getByRole('checkbox', { name: 'Hiện dòng thuyết minh' })).toBeChecked()
  await page.keyboard.press('Escape')
  await expect.poll(() => panelIsShown(page)).toBe(false)
  await expect.poll(() => captionIsShown(page)).toBe(true)
})

test('the game waits while the settings are open', async ({ page }) => {
  await clickSettingsIcon(page)
  await expect.poll(() => panelIsShown(page)).toBe(true)
  await page.waitForTimeout(300)
  const pictureWhenOpened = await gamePicture(page)
  await page.waitForTimeout(500)
  expect(await gamePicture(page)).toBe(pictureWhenOpened)
  await clickGame(page, 740, 1210)
  await expect(settingsPanel(page)).toHaveCount(0)
  await expect.poll(() => gamePicture(page)).not.toBe(pictureWhenOpened)
})

test('the game stays paused after the settings close', async ({ page }) => {
  await clickModeButton(page)
  await clickPauseButton(page)
  await clickSettingsIcon(page)
  await expect.poll(() => panelIsShown(page)).toBe(true)
  await page.keyboard.press('Escape')
  await expect.poll(() => panelIsShown(page)).toBe(false)
  await page.keyboard.down('ArrowRight')
  await page.waitForTimeout(500)
  expect(await robotIsAtStart(page)).toBe(true)
  await clickPauseButton(page)
  await expect.poll(() => robotIsAtStart(page)).toBe(false)
})

test('the game starts paused for visitors who prefer less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await expect(page.getByRole('button', { name: 'Tiếp tục' })).toBeEnabled()
  // The middle of the robot's body, drawn once the level has loaded.
  await expect.poll(() => pixelIs(page, 220, 1275, [46, 196, 182])).toBe(true)
  await page.waitForTimeout(300)
  const pictureAtStart = await gamePicture(page)
  await page.waitForTimeout(500)
  expect(await gamePicture(page)).toBe(pictureAtStart)
  await clickPauseButton(page)
  await expect(page.getByRole('button', { name: 'Tạm dừng' })).toBeAttached()
  await expect.poll(() => pixelIs(page, 220, 1275, [46, 196, 182])).toBe(false)
})

test('the sound icon switches the sound once per tap, also while paused', async ({ page }) => {
  await clickSoundIcon(page)
  await expect(page.getByRole('button', { name: 'Tắt tiếng' })).toBeAttached()
  await clickPauseButton(page)
  await expect(page.getByRole('button', { name: 'Tiếp tục' })).toBeAttached()
  const box = (await canvas(page).boundingBox())!
  const scale = box.width / 1080
  await page.touchscreen.tap(box.x + 96 * scale, box.y + 252 * scale)
  await expect(page.getByRole('button', { name: 'Bật tiếng' })).toBeAttached()
})

test('the settings open with the keyboard', async ({ page }) => {
  await page.getByRole('button', { name: 'Cài đặt' }).focus()
  await page.keyboard.press('Enter')
  await expect(settingsPanel(page)).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('textbox', { name: 'Tên người chơi' })).toBeFocused()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Space')
  await expect(page.getByRole('checkbox', { name: 'Hiện dòng thuyết minh' })).toBeChecked()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(settingsPanel(page)).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Cài đặt' })).toBeFocused()
})

test('visitor types a name in the settings, also with letters that move the robot', async ({ page }) => {
  await clickModeButton(page)
  await clickSettingsIcon(page)
  await expect.poll(() => panelIsShown(page)).toBe(true)
  await clickGame(page, 540, 900)
  const nameInput = page.getByRole('textbox', { name: 'Tên người chơi' })
  await expect(nameInput).toBeFocused()
  await page.keyboard.type('Dad X')
  await expect(nameInput).toHaveValue('Dad X')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Tự chơi' })).toBeEnabled()
  await clickSettingsIcon(page)
  await expect(nameInput).toHaveValue('Dad X')
})

test('visitor moves the robot with the keyboard', async ({ page }) => {
  await clickModeButton(page)
  await expect(canvas(page)).toBeFocused()
  await page.waitForTimeout(500)
  expect(await robotIsAtStart(page), 'robot waits for input').toBe(true)
  await page.keyboard.down('ArrowRight')
  await expect.poll(() => robotIsAtStart(page)).toBe(false)
})

test('visitor moves the robot with the touch buttons', async ({ page }) => {
  await clickModeButton(page)
  await page.getByRole('button', { name: 'Sang phải' }).hover()
  await page.waitForTimeout(300)
  expect(await robotIsAtStart(page)).toBe(true)
  await page.mouse.down()
  await expect.poll(() => robotIsAtStart(page)).toBe(false)
  await page.mouse.up()
})

test('records a clip that can be downloaded', async ({ page }) => {
  await clickRecordButton(page)
  await expect(page.getByRole('button', { name: 'Tự chơi' })).toBeDisabled()
  await page.waitForTimeout(2000)
  await page.getByRole('button', { name: 'Dừng và lưu clip' }).click()

  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Tải clip' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/^dario-game\.(mp4|webm)$/)
  expect((await readFile(await download.path())).length).toBeGreaterThan(10_000)
})
