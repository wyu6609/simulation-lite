import { test, expect } from './site.js'

test('PC inspection renders the five shared fans, keeps drawing when orbiting and returns to the desk',async({page,context})=>{
  await context.route('https://api.open-meteo.com/**',route=>route.fulfill({
    json:{current:{weather_code:0,temperature_2m:72,cloud_cover:12}},
  }))
  await context.route('https://www.yuwilliam.com/**',route=>route.fulfill({
    contentType:'text/html',body:'<h1>Portfolio</h1>',
  }))
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.addInitScript(()=>{
    window.rotorDraws=0
    const gl=WebGL2RenderingContext.prototype
    const draw=gl.drawElementsInstanced
    gl.drawElementsInstanced=function(mode,count,type,offset,instances){
      if(count===216 && instances===5)window.rotorDraws++
      return draw.call(this,mode,count,type,offset,instances)
    }
  })
  await page.goto('./?view=pc&quality=low&debug=performance',{waitUntil:'domcontentloaded'})
  await expect(page.locator('#controls')).toBeVisible({timeout:45000})
  await expect(page.locator('#pose')).toContainText('Back')
  await expect.poll(()=>page.evaluate(()=>window.rotorDraws),{timeout:15000}).toBeGreaterThan(0)
  await expect(page.locator('#performance')).toContainText('GPU objects',{timeout:15000})
  const before=await page.evaluate(()=>window.rotorDraws)
  const box=await page.locator('#view').boundingBox()
  await page.mouse.move(box.width*.65,box.height*.5)
  await page.mouse.down()
  await page.mouse.move(box.width*.4,box.height*.5,{steps:10})
  await page.mouse.up()
  await expect.poll(()=>page.evaluate(()=>window.rotorDraws)).toBeGreaterThan(before)
  await page.screenshot({path:test.info().outputPath('pc-instanced-fans.png')})
  await page.locator('#pose').click()
  await expect(page.locator('#pose')).toContainText('Stand up')
  await expect(page.locator('#monitor')).toBeVisible()
  expect(await page.locator('#view').evaluate(canvas=>canvas.getContext('webgl2').getError())).toBe(0)
  expect(errors).toEqual([])
})
