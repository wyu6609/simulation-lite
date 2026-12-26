import { test as base, expect } from '@playwright/test'
import {fileURLToPath} from 'node:url'
import {resolve,sep} from 'node:path'

const dist=fileURLToPath(new URL('../dist/',import.meta.url))
export const test=base.extend({
  context: async ({ context },use)=>{
    // Serve the packaged files inside the browser. No dev server or open
    // port is needed, including in network-isolated CI.
    if(!process.env.SIMULATION_URL) await context.route('http://127.0.0.1:4198/**',route=>{
      const url=new URL(route.request().url())
      const file=resolve(dist,decodeURIComponent(url.pathname.slice(1)) || 'index.html')
      if(!file.startsWith(resolve(dist)+sep))return route.abort()
      return route.fulfill({path:file})
    })
    await use(context)
  }
})
export {expect}
