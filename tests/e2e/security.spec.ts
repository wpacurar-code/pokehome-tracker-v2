import { expect, test } from '@playwright/test'

test('a script injected into the page never runs', async ({ page }) => {
  await page.goto('/')
  const blocked = await page.evaluate(async () => {
    const violation = new Promise<string>((resolve) =>
      document.addEventListener('securitypolicyviolation', (event) =>
        resolve(event.effectiveDirective),
      ),
    )
    const script = document.createElement('script')
    script.textContent = 'document.title = "injected"'
    document.body.append(script)
    return violation
  })
  expect(blocked).toBe('script-src-elem')
  await expect(page).not.toHaveTitle('injected')
})

test('the tracker cannot be shown inside another page', async ({ page }) => {
  await page.route('/framing-page', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<h1>Framing page</h1><iframe src="/"></iframe>',
    }),
  )
  await page.goto('/framing-page')
  await expect(page.getByRole('heading', { name: 'Framing page' })).toBeVisible()
  await expect(page.frameLocator('iframe').getByRole('heading')).toHaveCount(0)
})
