import { test, expect } from './site.js'

test('the portrait display loads its baked wallpaper in the packaged apartment', async ({page, context},info) => {
  await context.route('https://api.open-meteo.com/**', route => route.fulfill({
    json:{current:{weather_code:0,temperature_2m:65,cloud_cover:25}},
  }))
  await context.route('https://www.yuwilliam.com/**', route => route.fulfill({
    contentType:'text/html',body:'<!doctype html><title>Portfolio</title><h1>William Yu</h1>',
  }))
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  const wallpaper=page.waitForResponse(response=>response.url().endsWith('/portrait-wallpaper.webp'))
  await page.goto('./?quality=low',{waitUntil:'domcontentloaded'})
  await expect(page.locator('#controls')).toBeVisible({timeout:45000})
  const response=await wallpaper
  expect(response.ok()).toBe(true)
  expect((await response.body()).byteLength).toBeGreaterThan(0)
  await page.evaluate(async url=>{
    const img=new Image()
    img.src=url
    await img.decode()
    if(img.naturalWidth!==360 || img.naturalHeight!==640) throw Error('Unexpected wallpaper dimensions')
  },response.url())
  await page.waitForTimeout(400)
  expect(await page.locator('#view').evaluate(canvas=>canvas.getContext('webgl2').getError())).toBe(0)
  expect(errors).toEqual([])
  await page.screenshot({path:info.outputPath('portrait-wallpaper-desktop.png')})
})
