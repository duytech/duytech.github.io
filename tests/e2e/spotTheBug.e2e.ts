import { expect, test } from '@playwright/test'
import { questions } from '../../src/spotTheBug/questions'

test('the list opens one question on its own page', async ({ page }) => {
  await page.goto('/spot-the-bug')
  await page.getByRole('link', { name: 'ReportWorker (C#)' }).click()

  await expect(page).toHaveURL('/spot-the-bug/report-worker')
  await expect(page.getByRole('heading', { level: 1, name: 'ReportWorker (C#)' })).toBeVisible()
  await expect(page.getByText('public class ReportWorker')).toBeVisible()
  await expect(page.getByText('OrderService')).toHaveCount(0)
})

test('the list shows every question once, in groups', async ({ page }) => {
  await page.goto('/spot-the-bug')
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Backend', 'Frontend', 'Full stack', 'DevOps', 'System design'])
  await expect(page.getByRole('main').getByRole('link')).toHaveCount(questions.length)
  await expect(page.getByRole('list', { name: 'Full stack' }).getByRole('link')).toHaveText(['AppointmentBooking (React + .NET)', 'ProductReviews (Security, React + .NET)'])
})

test('hints stay hidden until the reader opens them, and show only for a question that has them', async ({ page }) => {
  const hintsSummary = page.getByText('Xem câu hỏi gợi ý')
  const firstHint = page.getByText('Gửi lỗi 5 lần thì _limit còn mấy chỗ?')

  await page.goto('/spot-the-bug/email-worker')
  await expect(hintsSummary).toBeVisible()
  await expect(firstHint).toBeHidden()

  await hintsSummary.click()
  await expect(firstHint).toBeVisible()

  await page.goto('/spot-the-bug/report-worker')
  await expect(page.getByRole('heading', { level: 1, name: 'ReportWorker (C#)' })).toBeVisible()
  await expect(hintsSummary).toHaveCount(0)
})

test('a design question shows its diagram and description in the chosen language', async ({ page }) => {
  const diagram = page.getByRole('region', { name: 'Flash sale' })

  await page.goto('/spot-the-bug/flash-sale-design')
  await expect(diagram).toContainText('Cổng thanh toán')
  await expect(page.getByRole('heading', { name: 'Mô tả thiết kế' })).toBeVisible()
  await expect(page.getByText('Gọi cổng thanh toán, mất 2–5 giây')).toBeVisible()

  await page.getByRole('button', { name: 'English' }).click()
  await expect(diagram).toContainText('Payment gateway')
  await expect(page.getByText('Call the payment gateway, which takes 2–5 seconds')).toBeVisible()
})

test('the answer stays hidden until the reader opens it', async ({ page }) => {
  const answerSummary = page.getByText('Xem đáp án')
  const vietnameseFix = page.getByText('xử lý xong mới ack')

  await page.goto('/spot-the-bug/flash-sale-design')
  await expect(answerSummary).toBeVisible()
  await expect(vietnameseFix).toBeHidden()

  await answerSummary.click()
  await expect(vietnameseFix).toBeVisible()
  await expect(page.getByText('RTO: hệ thống được phép dừng tối đa bao lâu?')).toBeVisible()
  await expect(page.getByRole('region', { name: 'một unit of work' })).toContainText('Transaction 1: giữ hàng')
  await expect(page.getByText('Order cần có RowVersion.')).toBeVisible()
  await expect(page.getByText('Vì sao cần outbox?')).toBeVisible()

  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.getByText('ack only after processing')).toBeVisible()
  await expect(page.getByText('Why use an outbox?')).toBeVisible()
  await expect(page.getByRole('region', { name: 'one unit of work' })).toContainText('Transaction 1: reserve the stock')

  await page.goto('/spot-the-bug/report-worker')
  await expect(page.getByRole('heading', { level: 1, name: 'ReportWorker (C#)' })).toBeVisible()
  await expect(page.locator('details')).toHaveCount(0)
})

test('a full stack question shows the C# code and the React code', async ({ page }) => {
  await page.goto('/spot-the-bug/appointment-booking')
  const codeBlocks = page.getByRole('region', { name: 'AppointmentBooking' })
  await expect(codeBlocks).toHaveCount(2)
  await expect(codeBlocks.first()).toContainText('public class AppointmentsController')
  await expect(codeBlocks.last()).toContainText('export function AppointmentBooking')
})

test('long code lines use the empty space on a large screen', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/spot-the-bug/account-api')
  const codeBlock = page.getByRole('region', { name: 'AccountApi' }).first()
  await expect(codeBlock).toContainText('public class Account')

  const textBox = (await page.locator('main > p').first().boundingBox())!
  const codeBox = (await codeBlock.boundingBox())!
  expect(codeBox.width, 'the code is wider than the text').toBeGreaterThan(textBox.width)

  const codeWidths = await codeBlock.evaluate((element) => ({ content: element.scrollWidth, visible: element.clientWidth }))
  expect(codeWidths.content, 'the code does not scroll sideways').toBeLessThanOrEqual(codeWidths.visible)

  const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth)
  expect(pageWidth, 'the page does not scroll sideways').toBeLessThanOrEqual(1440)
})

test('an unknown question shows the not found page', async ({ page }) => {
  await page.goto('/spot-the-bug/no-such-question')
  await expect(page.getByRole('heading', { name: 'Không tìm thấy trang' })).toBeVisible()
})
