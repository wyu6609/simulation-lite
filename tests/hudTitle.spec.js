import { test, expect } from './site.js'

test('DAYDREAM SIM LITE fits beside the portfolio link on one line at every HUD breakpoint',async ({ page }) => {
  // This is a CSS regression, not a WebGL benchmark. Load the real built
  // HTML, stylesheet and local fonts without booting the apartment.
  await page.route('**/*',route => route.request().resourceType()==='script' ? route.abort() : route.fallback())
  await page.goto(process.env.SIMULATION_URL || './',{waitUntil:'domcontentloaded'})
  await expect(page).toHaveTitle('Daydream Sim Lite | William Yu')
  const heading = page.locator('.identity h1')
  await expect(heading).toHaveText('DAYDREAM SIM LITE')
  await expect(heading).toBeVisible()
  for (const [width,height] of [[320,568],[360,780],[390,844],[410,844],[411,844],[430,932],[844,390],[768,1024],[1440,900],[1920,1080]]) {
    await page.setViewportSize({width,height})
    const { before,after,glyphs,lines } = await page.evaluate(async()=>{
      await document.fonts.ready
      const title = document.querySelector('.identity h1')
      const children = [...title.childNodes]
      function measure() {
        const box = selector => document.querySelector(selector).getBoundingClientRect().toJSON()
        return { icon:box('.identity img'), title:box('.identity h1'), subtitle:box('.identity p'), link:box('#portfolio') }
      }
      const after = measure()
      const range = document.createRange()
      range.selectNodeContents(title)
      const glyphs = range.getBoundingClientRect().toJSON()
      const lines = Math.round(after.title.height / parseFloat(getComputedStyle(title).lineHeight))
      // Compare against the previous title and its original horizontal scaling.
      const original = document.createElement('span')
      original.textContent = 'DAYDREAM SIM'
      original.style.cssText = 'display:inline-block;white-space:nowrap;transform:scaleX(.795);transform-origin:left center;margin-right:-1.871em'
      title.replaceChildren(original)
      const before = measure()
      title.replaceChildren(...children)
      return { before,after,glyphs,lines }
    })
    const viewport = `${width}x${height}`
    expect(lines,viewport).toBe(1)
    expect(glyphs.left,viewport).toBeGreaterThan(after.icon.right)
    expect(glyphs.right,viewport).toBeLessThan(after.link.left)
    expect(after.link.right,viewport).toBeLessThanOrEqual(width)
    // The title and its subtitle share a column that can grow to fit LITE.
    for (const key of ['icon','title','subtitle','link']) {
      const axes = key==='icon' || key==='link' ? ['x','y','width','height'] : ['x','y','height']
      for (const axis of axes) {
        expect(Math.abs(before[key][axis]-after[key][axis]),`${key} ${axis} at ${viewport}`).toBeLessThan(.3)
      }
    }
  }
})
