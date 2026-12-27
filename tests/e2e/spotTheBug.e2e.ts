import { expect, test } from '@playwright/test'

test('the list opens one question on its own page', async ({ page }) => {
  await page.goto('/spot-the-bug')
  await page.getByRole('link', { name: 'ReportWorker (C#)' }).click()

  await expect(page).toHaveURL('/spot-the-bug/report-worker')
  await expect(page.getByRole('heading', { level: 1, name: 'ReportWorker (C#)' })).toBeVisible()
  await expect(page.getByText('public class ReportWorker')).toBeVisible()
  await expect(page.getByText('OrderService')).toHaveCount(0)
})

test('hints show only for a question that has them', async ({ page }) => {
  const hintsHeading = page.getByRole('heading', { name: 'Câu hỏi gợi ý' })

  await page.goto('/spot-the-bug/email-worker')
  await expect(hintsHeading).toBeVisible()
  await expect(page.getByText('Gửi lỗi 5 lần thì _limit còn mấy chỗ?')).toBeVisible()

  await page.goto('/spot-the-bug/report-worker')
  await expect(page.getByRole('heading', { level: 1, name: 'ReportWorker (C#)' })).toBeVisible()
  await expect(hintsHeading).toHaveCount(0)
})

test('an unknown question shows the not found page', async ({ page }) => {
  await page.goto('/spot-the-bug/no-such-question')
  await expect(page.getByRole('heading', { name: 'Không tìm thấy trang' })).toBeVisible()
})
