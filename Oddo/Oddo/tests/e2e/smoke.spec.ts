import { test, expect } from '@playwright/test'

test.describe('GlobeTrotter smoke tests', () => {
  test('login page renders cleanly', async ({ page }) => {
    await page.goto('/login')
    await expect(page.locator('body')).toContainText(/sign in|log in|globetrotter/i)
  })

  test('invalid public share link returns clean error view', async ({ page }) => {
    const res = await page.request.get('/api/share/nonexistent-token-123456')
    expect([404, 400]).toContain(res.status())
  })

  test('unauthenticated access to /trips redirects to /login', async ({ page }) => {
    await page.goto('/trips')
    await expect(page).toHaveURL(/\/login/)
  })

  test('weather endpoint validates query params gracefully', async ({ request }) => {
    const bad = await request.get('/api/weather?lat=999&lon=0&date=invalid')
    expect(bad.status()).toBe(400)
  })
})
