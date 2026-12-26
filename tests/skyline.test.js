import assert from 'node:assert/strict'
import test from 'node:test'
import { Group } from 'three'
import { createSkyline } from '../src/skyline.js'
import { ferryPose } from '../src/sky/ferrySchedule.js'

test('the entire outdoor view stays within two draws and reuses the same two textures',t=>{
  const ctx={fillRect(){}}
  const document=globalThis.document
  t.after(()=>{
    if (document===undefined) delete globalThis.document
    else globalThis.document=document
  })
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  const group=new Group(), update=createSkyline(group)
  const weather={day:1,dusk:0,night:0,wind:1,windSpeed:1,clouds:.1,rain:0,snow:0,fog:0}
  const maps=new Set()
  let triangles=0,draws=0
  group.traverse(object=>{
    if (!object.isMesh) return
    draws++
    triangles+=object.geometry.index.count/3
    for (const {value} of Object.values(object.material.uniforms)) {
      if (value.isTexture) maps.add(value)
    }
  })
  assert.equal(draws,2)
  assert.ok(triangles<=2000)
  assert.equal(maps.size,2)
  for (const map of maps) {
    assert.equal(map.isRenderTargetTexture,false)
    assert.ok(map.image.width*map.image.height<=1536*192)
  }
  const {poses,phase}=group.getObjectByName('Newport, ferries and flights').material.uniforms
  const sky=group.getObjectByName('Manhattan and Hudson').material
  const cloudSample=sky.fragmentShader.match(/vec2 cloudUV = ([^;]+);/)[1]
  assert.equal(cloudSample,'vec2(p.x*.64,y*.19)')
  update(0,.03,weather)
  const waterDrift=sky.uniforms.drift.value
  const shuttle=poses.value[1]
  const initial=shuttle.clone()
  update(50,.03,weather,false)
  assert.ok(!group.visible && shuttle.equals(initial))
  update(60,.03,{...weather,day:0,night:1},true)
  assert.ok(sky.uniforms.drift.value>waterDrift) // River remains animated.
  const at=ferryPose(60,{})
  assert.ok(group.visible)
  assert.deepEqual(phase.value.toArray(),[0,0,1])
  assert.equal(shuttle.elements[12],at.x)
  assert.equal(shuttle.elements[14],-at.depth)
})
