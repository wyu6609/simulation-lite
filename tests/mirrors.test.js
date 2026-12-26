import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { createMirrors } from '../src/mirrors.js'

function setup() {
  const scene=new THREE.Scene()
  const mirrors=createMirrors(scene)
  return {mirrors,vanity:scene.getObjectByName('Vanity mirror'),side:scene.getObjectByName('Cabinet mirror')}
}

test('static mirrors stay visible without reflection rendering or render targets',()=>{
  const {mirrors,vanity,side}=setup()
  const renderer={render(){throw Error('Unexpected reflection render')}}
  mirrors.update(renderer,null,0,0)
  mirrors.invalidate()
  for (const pane of [vanity,side]) {
    assert.ok(pane.visible && pane.parent)
    assert.equal(pane.material.map,null)
  }
  mirrors.dispose()
  assert.equal(vanity.parent,null)
  assert.equal(side.parent,null)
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
