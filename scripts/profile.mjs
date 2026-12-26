import { chromium } from '@playwright/test'
import {resolve,sep} from 'node:path'
import {statSync} from 'node:fs'

// Use a fresh browser context per build, identical clock and clear weather.
// WebGL draws run on Chromium's software renderer, not on an Android SoC.
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
  for(const build of process.argv.length>2?process.argv.slice(2):['dist']){
    const root=resolve(build)
    const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:360,height:780},deviceScaleFactor:2,reducedMotion:'reduce'})
    const failed=[],files=new Map()
    page.on('pageerror',e=>failed.push(e.message))
    await page.clock.setFixedTime(new Date('2026-06-20T16:08:00Z'))
    await page.route('**/*', route=>{
      const url=new URL(route.request().url())
      if(url.hostname==='api.open-meteo.com')return route.fulfill({json:{current:{weather_code:0,temperature_2m:72,cloud_cover:12}}})
      if(url.hostname==='www.yuwilliam.com')return route.fulfill({contentType:'text/html',body:'<h1>Portfolio</h1>'})
      if(url.hostname!=='127.0.0.1')return route.abort()
      const file=resolve(root,decodeURIComponent(url.pathname.slice(1))||'index.html')
      if(!file.startsWith(root+sep))return route.abort()
      files.set(file,statSync(file).size)
      return route.fulfill({path:file})
    })
    await page.goto('http://127.0.0.1:4198/?quality=ultra-low&debug=performance',{waitUntil:'domcontentloaded'})
    await page.locator('#controls').waitFor({timeout:45000})
    const stats=page.locator('#performance')
    console.log(build,'boot to controls (ms)',Math.round(await page.evaluate(()=>performance.now())))
    async function sample(name){
      await page.waitForTimeout(2800)
      if(failed.length)throw Error(failed.join(', '))
      console.log(name,'\n'+await stats.innerText())
      if(process.env.PROFILE_SCREENSHOTS)await page.screenshot({path:process.env.PROFILE_SCREENSHOTS+'-'+name+'.png'})
    }
    await sample('desk')
    await page.locator('#pose').tap()
    await sample('lounge')
    // Look toward the kitchen from the same standing spot.
    await page.mouse.move(300,335)
    await page.mouse.down()
    await page.mouse.move(94,335)
    await page.mouse.up()
    await sample('island')
    console.log('Local requested bytes (uncompressed, unique)',[...files.values()].reduce((a,b)=>a+b,0))
    await page.close()
  }
}finally{await browser.close()}
