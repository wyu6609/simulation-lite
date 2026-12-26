import { test, expect } from './site.js'

const fullVersion = 'https://wyu6609.github.io/simulation/'

for (const mobile of [true, false]) {
  test.describe(mobile ? '320px phone' : 'desktop', () => {
    test.use({
      viewport: mobile ? { width: 320, height: 568 } : { width: 1152, height: 720 },
      hasTouch: mobile, isMobile: mobile, reducedMotion: 'reduce',
    })

    test('the full version link fits in Controls and opens in the same tab', async ({ page, context }) => {
      await context.route('https://api.open-meteo.com/**', route => route.fulfill({
        json: { current: { weather_code: 0, temperature_2m: 65, cloud_cover: 10 } },
      }))
      await context.route('https://www.yuwilliam.com/**', route => route.fulfill({
        contentType: 'text/html', body: '<title>Portfolio</title>',
      }))
      await context.route(fullVersion, route => route.fulfill({
        contentType: 'text/html', body: '<title>Full simulation</title>',
      }))
      await page.goto('./?quality=ultra-low', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('#controls')).toBeVisible({ timeout: 45_000 })
      if (mobile) await page.locator('#help').tap()
      else await page.keyboard.press('?')

      const menu = page.locator('#manual')
      const link = menu.getByRole('link', { name: 'Try Full Version', exact: true })
      await expect(link).toBeVisible()
      await expect(link).toHaveAttribute('href', fullVersion)
      await page.evaluate(() => document.fonts.ready)
      await expect(link).toBeInViewport({ ratio: 1 })
      expect(await menu.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
      expect((await link.boundingBox()).y).toBeGreaterThan((await menu.locator('#showPerformance').boundingBox()).y)

      if (mobile) await link.tap()
      else await link.press('Enter')
      await expect(page).toHaveURL(fullVersion)
      await expect(page).toHaveTitle('Full simulation')
      expect(context.pages()).toHaveLength(1)
    })
  })
}
