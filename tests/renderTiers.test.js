import assert from 'node:assert/strict'
import test from 'node:test'
import { adaptiveScale, bufferSize, levels } from '../src/renderTiers.js'

test('a 360 x 780 DPR 2 handset keeps the same drawing budget after rotation', () => {
  assert.deepEqual(levels, ['ultra-low', 'low', 'medium', 'high'])
  const sizes = [[241,522], [294,638], [372,806], [450,975]]
  for (const [tier, [w,h]] of sizes.entries()) {
    assert.deepEqual(bufferSize(360,780,2,true,tier), [w,h])
    assert.deepEqual(bufferSize(780,360,2,true,tier), [h,w])
  }
  assert.deepEqual(bufferSize(360,780,2,true,0,.7), [168,365])
})

test('high-DPR phones and desktops obey each tier cap and preserve the viewport aspect', () => {
  for (const [touch,budgets] of [[true,[126000,188000,300000,520000]], [false,[360000,650000,1100000,1800000]]]) {
    for (const [tier,budget] of budgets.entries()) {
      for (const [width,height] of [[1920,1080],[1080,1920]]) {
        const [w,h] = bufferSize(width,height,3,touch,tier)
        assert.ok(w*h <= budget && (w+1)*(h+1) > budget)
        assert.ok(Math.abs(w*height-h*width) < Math.max(width,height))
      }
    }
  }
  assert.deepEqual(bufferSize(320,240,4,true,3), [400,300])
  assert.deepEqual(bufferSize(320,240,4,false,3), [480,360])
  assert.deepEqual(bufferSize(320,240,1,false,3), [320,240])
  assert.deepEqual(bufferSize(1,1,1,true,0,.7), [1,1])
})

// A sample window is 32 active frames. Only its final frame may request a resize.
function windowOf(scale, ms, auto = true, slowFrames = 0) {
  for (let i=0; i<31; i++) {
    assert.equal(scale.sample((i < slowFrames ? 60 : ms)/1000,auto),false)
  }
  return scale.sample(ms/1000,auto)
}

test('Auto discounts isolated spikes and drops quickly on sustained or recurring slow frames', () => {
  const scale = adaptiveScale()
  assert.equal(windowOf(scale,30,true,1),false)
  assert.equal(windowOf(scale,30,true,5),false)
  assert.equal(scale.p95,60)
  assert.equal(windowOf(scale,30,true,6),true)
  assert.equal(scale.quality,.9)
  assert.equal(windowOf(scale,39),true)
  assert.equal(scale.quality,.8)
  assert.equal(windowOf(scale,50),true)
  assert.equal(scale.quality,.7)
  assert.equal(windowOf(scale,60),false)
  for (let i=0; i<5; i++) windowOf(scale,60)
  assert.equal(scale.quality,.7)
  assert.equal(windowOf(scale,60),false)
})

test('Auto requires four consecutive fast windows per recovery step and never exceeds native scale', () => {
  const scale = adaptiveScale()
  windowOf(scale,45)
  for (let i=0; i<3; i++) assert.equal(windowOf(scale,16),false)
  assert.equal(windowOf(scale,25),false)
  assert.equal(scale.quality,.9)
  for (const expected of [.95,1]) {
    for (let i=0; i<3; i++) assert.equal(windowOf(scale,16),false)
    assert.equal(windowOf(scale,16),true)
    assert.ok(Math.abs(scale.quality-expected) < 1e-9)
  }
  for (let i=0; i<5; i++) assert.equal(windowOf(scale,16),false)
  assert.equal(scale.quality,1)
})

test('manual mode reports frame timing while holding the selected resolution', () => {
  const scale = adaptiveScale()
  scale.restart(.8)
  for (const ms of [65,16]) {
    for (let i=0; i<5; i++) assert.equal(windowOf(scale,ms,false),false)
    assert.equal(scale.p95,ms)
    assert.equal(scale.quality,.8)
  }
})

test('reset clears partial samples and recovery history, restart also sets the scale', () => {
  const scale = adaptiveScale()
  windowOf(scale,50)
  for (let i=0; i<3; i++) windowOf(scale,16)
  for (let i=0; i<30; i++) scale.sample(.055,true)
  scale.reset()
  assert.equal(scale.p95,0)
  assert.equal(scale.quality,.9)
  for (const dt of [0,-.01,.251,2]) assert.equal(scale.sample(dt,true),false)
  assert.equal(windowOf(scale,16),false)
  assert.equal(scale.p95,16)
  assert.equal(scale.quality,.9)
  scale.restart(.7)
  assert.equal(scale.quality,.7)
  assert.equal(scale.p95,0)
  scale.restart()
  assert.equal(scale.quality,1)
})
