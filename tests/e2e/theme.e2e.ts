import { expect, test, type Page } from '@playwright/test'

function themeButton(page: Page) {
  return page.getByRole('button', { name: 'Giao diện tối' })
}

async function readPageColors(page: Page) {
  return page.evaluate(() => {
    const pageStyle = getComputedStyle(document.documentElement)

    return { text: pageStyle.color, background: pageStyle.backgroundColor }
  })
}

// Chromium's default colors.
const LIGHT_COLORS = { text: 'rgb(0, 0, 0)', background: 'rgb(255, 255, 255)' }
const DARK_COLORS = { text: 'rgb(255, 255, 255)', background: 'rgb(18, 18, 18)' }

test('follows the operating system until a theme is chosen', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/')
  await expect(themeButton(page)).toHaveAttribute('aria-pressed', 'false')
  expect(await readPageColors(page)).toEqual(LIGHT_COLORS)

  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(themeButton(page)).toHaveAttribute('aria-pressed', 'true')
  expect(await readPageColors(page)).toEqual(DARK_COLORS)
})

test('keeps the dark theme after a reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/')
  await themeButton(page).click()
  await expect(themeButton(page)).toHaveAttribute('aria-pressed', 'true')
  expect(await readPageColors(page)).toEqual(DARK_COLORS)

  await page.reload()
  await expect(themeButton(page)).toHaveAttribute('aria-pressed', 'true')
  expect(await readPageColors(page)).toEqual(DARK_COLORS)
})

test('the chosen light theme wins over a dark operating system', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  await themeButton(page).click()
  await page.reload()
  await expect(themeButton(page)).toHaveAttribute('aria-pressed', 'false')
  expect(await readPageColors(page)).toEqual(LIGHT_COLORS)
})

test('applies the saved theme before the app starts', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.addInitScript(() => localStorage.setItem('theme', 'dark'))
  // Without the app code only the script in index.html can set the theme.
  await page.route('**/assets/*.js', (route) => route.abort())
  await page.goto('/')
  expect(await readPageColors(page)).toEqual(DARK_COLORS)
})
