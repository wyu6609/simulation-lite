import { readFile, writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const art = await readFile(new URL('../src/wallpaperArt.js', import.meta.url), 'utf8')
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.route('http://wallpaper.local/**', route => route.fulfill(
    new URL(route.request().url()).pathname === '/art.js'
      ? { contentType: 'application/javascript', body: art }
      : { contentType: 'text/html', body: '<!doctype html><title>Wallpaper bake</title>' }
  ))
  await page.goto('http://wallpaper.local/')
  const encoded = await page.evaluate(async () => {
    const { createWallpaperLayers } = await import('/art.js')
    const { sky, far, high, near, meadow } = createWallpaperLayers()
    const canvas = document.createElement('canvas')
    canvas.width = 360
    canvas.height = 640
    const ctx = canvas.getContext('2d')
    // Composite the original illustrated layers at their unshifted positions,
    // including the shader's clamped lower edges. No clock is baked in.
    ctx.drawImage(sky, 0, 0)
    ctx.drawImage(sky, 0, sky.height - 1, 360, 1, 0, sky.height, 360, 640 - sky.height)
    for (const { canvas: bank, bottom } of [far, high, near]) {
      ctx.drawImage(bank, -48, bottom - bank.height)
      ctx.drawImage(bank, 48, bank.height - 1, 360, 1, 0, bottom, 360, 640 - bottom)
    }
    ctx.drawImage(meadow, -12, 490)
    return canvas.toDataURL('image/webp', 0.94).split(',')[1]
  })
  const bytes = Buffer.from(encoded, 'base64')
  await writeFile(new URL('../public/portrait-wallpaper.webp', import.meta.url), bytes)
  console.log('Static portrait wallpaper:', bytes.length, 'bytes (360 x 640)')
} finally {
  await browser.close()
}
