import test from 'node:test'
import assert from 'node:assert/strict'
import { MeshBasicMaterial } from 'three'
import { bindPortraitWallpaper } from '../src/displays.js'

test('portrait wallpaper uses one static texture, repainting only on clock or asset changes', t => {
  const original = globalThis.document
  t.after(() => {
    if (original === undefined) delete globalThis.document
    else globalThis.document = original
  })
  const images = [], times = []
  const context = {
    drawImage(...args) { images.push(args) },
    fillRect(){}, save(){}, restore(){}, translate(){}, beginPath(){},
    roundRect(){}, fill(){}, fillText(time){times.push(time)},
    createLinearGradient(){return { addColorStop(){} }},
  }
  globalThis.document = {createElement: () => ({getContext: () => context})}
  const material = new MeshBasicMaterial()
  const image = {naturalWidth:360}
  let minute
  const invalidate = bindPortraitWallpaper({onMinute(fn){minute=fn;fn('9:41 AM')}},material,image)
  const map = material.map
  assert.ok(map.isCanvasTexture)
  assert.equal(material.isShaderMaterial,undefined)
  assert.deepEqual([map.image.width,map.image.height],[360,640])
  assert.deepEqual(images,[[image,0,0,360,640]])
  const version = map.version
  for (let i=0;i<120;i++) material.onBeforeRender()
  assert.equal(map.version,version)
  assert.equal(images.length,1)
  minute('9:42 AM')
  assert.equal(images.length,1)
  material.onBeforeRender()
  assert.equal(map.version,version+1)
  assert.deepEqual(times,['9:41 AM','9:42 AM'])
  assert.strictEqual(material.map,map)
  // Image/font readiness requests one repaint; subsequent frames remain static.
  invalidate()
  material.onBeforeRender()
  material.onBeforeRender()
  assert.equal(map.version,version+2)
  assert.equal(images.length,3)
  material.dispose()
  map.dispose()
})
