import { expect, test, type Page } from '@playwright/test'

const canvas = (page: Page) => page.locator('.phaser-host canvas')
const gamePicture = (page: Page) => canvas(page).evaluate((element) => (element as HTMLCanvasElement).toDataURL())

/** The average canvas x of the soldiers' blue pixels. */
function squadX(page: Page) {
  return canvas(page).evaluate((element) => {
    const { width, height } = element as HTMLCanvasElement
    const context = (element as HTMLCanvasElement).getContext('2d')!
    const { data } = context.getImageData(0, 0, width, height)
    let pixelCount = 0
    let sumOfX = 0
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] === 0x2f && data[i + 1] === 0x6f && data[i + 2] === 0xed) {
        pixelCount += 1
        sumOfX += (i / 4) % width
      }
    }

    return sumOfX / pixelCount
  })
}

test.beforeEach(async ({ page }) => {
  await page.goto('/zombie-game')
  await page.getByRole('button', { name: 'Bắt đầu' }).click()
  await expect(canvas(page)).toBeFocused()
})

test('the arrow keys move the squad', async ({ page }) => {
  await page.keyboard.down('ArrowLeft')
  await expect.poll(() => squadX(page)).toBeLessThan(350)
  await page.keyboard.up('ArrowLeft')
  await page.keyboard.down('ArrowRight')
  await expect.poll(() => squadX(page)).toBeGreaterThan(700)
})

test('dragging moves the squad', async ({ page }) => {
  const box = (await canvas(page).boundingBox())!
  const middleY = box.y + box.height / 2
  await page.mouse.move(box.x + box.width / 2, middleY)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.25, middleY, { steps: 5 })
  await page.mouse.up()
  await expect.poll(() => squadX(page)).toBeLessThan(350)
})

test('pausing stops the game until it is resumed', async ({ page }) => {
  await page.getByRole('button', { name: 'Tạm dừng' }).click()
  await page.waitForTimeout(300)
  const pictureWhenPaused = await gamePicture(page)
  await page.waitForTimeout(500)
  expect(await gamePicture(page)).toBe(pictureWhenPaused)
  await page.getByRole('button', { name: 'Tiếp tục' }).click()
  await expect.poll(() => gamePicture(page)).not.toBe(pictureWhenPaused)
})

test('standing still loses, and the visitor can play again', async ({ page }) => {
  test.setTimeout(60_000)
  await expect(page.getByText('Đội lính đã thua!')).toBeVisible({ timeout: 45_000 })
  await page.getByRole('button', { name: 'Chơi lại' }).click()
  await expect(page.getByText('Đội lính đã thua!')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Tạm dừng' })).toBeEnabled()
})

test('levels are locked until the one before is won, and the browser remembers it', async ({ page }) => {
  await page.reload()
  await expect(page.getByRole('button', { name: 'Màn 1' })).toBeEnabled()
  await expect(page.getByRole('button', { name: 'Màn 2' })).toBeDisabled()
  await page.evaluate(() => localStorage.setItem('zombie-game-unlocked-level', '3'))
  await page.reload()
  await expect(page.getByText('Màn 3 · Cầu Đầm Lầy')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Màn 4' })).toBeDisabled()
  const frameBox = (await page.locator('.game-frame').boundingBox())!
  const lastButtonBox = (await page.getByRole('button', { name: 'Màn 5' }).boundingBox())!
  const frameRight = frameBox.x + frameBox.width
  const lastButtonRight = lastButtonBox.x + lastButtonBox.width
  expect(lastButtonRight, 'the level buttons fit inside the game').toBeLessThanOrEqual(frameRight)
  await page.getByRole('button', { name: 'Màn 2' }).click()
  await expect(page.getByText('Boss Nhện Chúa: liên tục gọi zombie')).toBeVisible()
  await page.getByRole('button', { name: 'Bắt đầu' }).click()
  await expect(page.getByRole('button', { name: 'Tạm dừng' })).toBeEnabled()
})
