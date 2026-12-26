import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { createMirrors } from '../src/mirrors.js'

function setup() {
  const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(58,1.6,.025,100)
  const wall=new THREE.Group(), sky=new THREE.Group(), shadow=new THREE.Group()
  wall.name='Bathroom door'
  sky.name='Hudson'
  shadow.name='Contact shadows'
  shadow.visible=false
  scene.add(wall,sky,shadow)
  const mirrors=createMirrors(scene)
  const vanity=scene.getObjectByName('Vanity mirror'), side=scene.getObjectByName('Cabinet mirror')
  const passes=[]
  const renderer={
    target:null,
    getRenderTarget(){ return this.target },
    setRenderTarget(target){ this.target=target },
    render(room,reflection) {
      assert.strictEqual(room,scene)
      assert.ok(reflection.layers.isEnabled(1))
      for (const object of [sky,shadow,vanity,side]) assert.equal(object.visible,false)
      passes.push([this.target.width,this.target.height])
    },
  }
  function draw(time,tier=0) {
    mirrors.update(renderer,camera,time,tier)
    assert.equal(sky.visible,true)
    assert.equal(shadow.visible,false)
    assert.equal(renderer.target,null)
  }
  return {camera,mirrors,vanity,side,sky,shadow,wall,passes,draw,renderer}
}

test('low tier staggers small mirror captures, respects occlusion and includes the head',()=>{
  const {camera,passes,draw,wall,vanity,side,mirrors}=setup()
  camera.position.set(5.83,1.61,5.92)
  camera.rotation.y=-Math.PI/2
  draw(0)
  assert.ok(vanity.visible)
  draw(16)
  assert.ok(side.visible)
  draw(35)
  draw(124)
  assert.deepEqual(passes,[[128,128],[64,128]])
  draw(125)
  draw(141)
  assert.equal(passes.length,4)
  camera.rotation.y=Math.PI/2
  draw(300)
  assert.ok(!vanity.visible && !side.visible)
  camera.rotation.y=-Math.PI/2
  camera.position.set(4,1.61,5.92)
  wall.position.z=5.47-6.4075
  draw(500)
  assert.equal(passes.length,4)
  wall.position.z=0
  draw(600,2)
  assert.deepEqual(passes.at(-1),[192,192])
  mirrors.dispose()
  assert.equal(vanity.parent,null)
  assert.equal(side.parent,null)
})

test('losing graphics memory keeps both mirrors mounted and refreshes their images',()=>{
  const {camera,passes,draw,vanity,side,mirrors}=setup()
  camera.position.set(5.83,1.61,5.92)
  camera.rotation.y=-Math.PI/2
  draw(0)
  draw(16)
  mirrors.invalidate()
  assert.ok(vanity.parent && side.parent)
  assert.ok(!vanity.visible && !side.visible)
  draw(32)
  draw(48)
  assert.ok(vanity.visible && side.visible)
  assert.equal(passes.length,4)
})

test('an interrupted reflection restores the main camera target and all visibility flags',()=>{
  const {camera,sky,shadow,renderer,draw}=setup()
  camera.position.set(5.83,1.61,5.92)
  camera.rotation.y=-Math.PI/2
  renderer.render=()=>{ throw Error('interrupted') }
  assert.throws(()=>draw(0),/interrupted/)
  assert.equal(renderer.target,null)
  assert.equal(sky.visible,true)
  assert.equal(shadow.visible,false)
})

test('cabinet responds to gaze, panel hit and a tap on the exposed shelves',()=>{
  const {mirrors:{cabinet}}=setup()
  const player={x:6.2,y:1.6,z:5.96,yaw:0,pitch:0}
  assert.equal(cabinet.nearby(player),null)
  const shelves=new THREE.Ray(new THREE.Vector3(player.x,player.y,player.z),
    new THREE.Vector3(.78,0,-.64).normalize())
  assert.equal(cabinet.nearby(player,shelves).label,'Open cabinet')
  cabinet.toggle()
  cabinet.update(.21,false)
  assert.ok(cabinet.door.rotation.y>0 && cabinet.door.rotation.y<1.52)
  cabinet.update(.21,false)
  assert.equal(cabinet.nearby(player,shelves).label,'Close cabinet')
  const panel=new THREE.Ray(new THREE.Vector3(6.2,1.61,5.71),new THREE.Vector3(1,0,0))
  assert.equal(cabinet.nearby(player,panel).label,'Close cabinet')
  cabinet.toggle()
  cabinet.update(.01,true)
  assert.equal(cabinet.door.rotation.y,0)
})
