import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import { layout, facingCloset, facingLaundry } from '../src/entryLayout.js'
import { createLaundryCloset, createShoeCloset } from '../src/closets.js'
import { atFrontDoor } from '../src/navigation.js'

const { landingRight: x, laundryZ: z, laundryWidth, laundrySweep } = layout
const eye = { x: layout.exitX, z, y: 1.62, pitch: -0.2, yaw: -Math.PI / 2 }

test('the recessed laundry clears the bathroom and leaves 1.12 metres of wall by the exit', () => {
  const start = z - laundryWidth / 2, end = z + laundryWidth / 2
  assert.ok(start > layout.bathBack + 0.12, 'laundry starts beyond the bathroom return')
  assert.ok(Math.abs(layout.exitWall - end - 1.12) < 1e-5)
  assert.ok(start < layout.closetZ - 0.9 && end > layout.closetZ - 0.9 && end < layout.closetZ + 0.9,
    'part of the laundry opening still faces the hanging organizer')
  assert.ok(!atFrontDoor({ ...eye, z: end, yaw: Math.PI }), 'the whole laundry opening is outside exit range')
})

test('the laundry, shoe closet and exit have distinct targets for keyboard and touch', () => {
  assert.ok(facingLaundry(eye) && !facingCloset(eye) && !atFrontDoor(eye))
  const exit = { ...eye, z: layout.exitWall - 0.75, yaw: Math.PI }
  assert.ok(atFrontDoor(exit) && !facingLaundry(exit))
  const shoes = { ...eye, yaw: Math.PI / 2, z: layout.closetZ }
  assert.ok(facingCloset(shoes) && !facingLaundry(shoes))
  const tap = new THREE.Ray(new THREE.Vector3(eye.x, eye.y, z), new THREE.Vector3(1, 0, 0))
  const towardExit = { ...eye, yaw: Math.PI }
  assert.ok(facingLaundry(towardExit, tap) && !facingCloset(towardExit, tap))
  assert.ok(!facingLaundry({ ...eye, z: z - laundryWidth / 2 - 0.05 }))
  assert.ok(!facingLaundry({ ...eye, x: 5.5 }))
  assert.ok(!facingLaundry({ ...eye, pitch: 1 }))
})

test('wood doors reveal the LG stack and reverse without entering the walking lane', () => {
  const scene = new THREE.Scene()
  const unit = createLaundryCloset(scene, x, z)
  const stack = scene.getObjectByName('Laundry stack')
  const leaves = scene.getObjectByName('Laundry louvers')
  const ray = new THREE.Raycaster(new THREE.Vector3(eye.x, 1.4, z + 0.07), new THREE.Vector3(1, 0, 0))
  scene.updateMatrixWorld()
  assert.ok(!stack.visible && !unit.open)
  assert.equal(stack.children.length,0)
  assert.equal(ray.intersectObjects(scene.children)[0].object, leaves)
  unit.setOpen(true)
  unit.update(0.3)
  const before = leaves.instanceMatrix.array.slice()
  unit.setOpen(false)
  assert.deepEqual(leaves.instanceMatrix.array, before)
  unit.update(0.1)
  assert.ok(stack.visible)
  const bounds = new THREE.Box3()
  for (const opening of [true, false]) {
    unit.setOpen(opening)
    for (let step = 0; step < 45; step++) {
      unit.update(1 / 60)
      for (const mesh of [leaves, scene.getObjectByName('Laundry pulls')]) {
        mesh.computeBoundingBox()
        bounds.setFromObject(mesh)
        assert.ok(bounds.min.x >= x - laundrySweep)
        assert.ok(bounds.min.z >= z - laundryWidth / 2 && bounds.max.z <= z + laundryWidth / 2)
      }
    }
    assert.equal(stack.visible, opening)
    if (opening) assert.equal(ray.intersectObjects(scene.children)[0].object.name, 'LG washer and dryer')
  }
  const version = leaves.instanceMatrix.version
  unit.update(0.05)
  assert.equal(leaves.instanceMatrix.version, version)
})

const { landingLeft: shoeX, closetZ: shoeZ } = layout

test('the closet conceals the shoe collection while shut and reverses without snapping', () => {
  const scene = new THREE.Scene()
  const closet = createShoeCloset(scene, shoeX, shoeZ)
  const doors = scene.getObjectByName('Closet louvers')
  const contents = scene.getObjectByName('Shoe collection')
  const start = doors.instanceMatrix.array.slice()
  assert.ok(!closet.open && !contents.visible)
  assert.equal(contents.children.length, 0, 'build the organizer only on opening')
  closet.setOpen(true)
  assert.ok(closet.open)
  closet.update(0.22)
  assert.ok(contents.visible)
  const organizer = contents.getObjectByName('Hanging shoe organizer')
  assert.ok(organizer)
  const partial = doors.instanceMatrix.array.slice()
  assert.notDeepEqual(partial, start)
  closet.setOpen(false)
  assert.ok(!closet.open)
  assert.deepEqual(doors.instanceMatrix.array, partial)
  closet.update(0.11)
  assert.ok(contents.visible)
  closet.update(0.13)
  assert.deepEqual(doors.instanceMatrix.array, start)
  assert.ok(!contents.visible)
  const version = doors.instanceMatrix.version
  closet.update(0.1)
  assert.equal(doors.instanceMatrix.version, version)
  closet.setOpen(true)
  closet.update(1)
  assert.ok(contents.visible)
  assert.ok(contents.getObjectByName('Hanging shoe organizer') === organizer, 'reuse the organizer on re-entry')
})

test('all folds and pulls stay inside the jambs and out of the hallway path', () => {
  const scene = new THREE.Scene()
  const closet = createShoeCloset(scene, shoeX, shoeZ)
  const bounds = new THREE.Box3()
  const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(-1, 0, 0))
  function hit(offset, height) {
    ray.ray.origin.set(shoeX + 0.8, height, shoeZ + offset)
    return ray.intersectObjects(scene.children, true)[0]
  }
  scene.updateMatrixWorld()
  for (const offset of [-0.61, -0.07, 0.07, 0.37, 0.61]) {
    assert.equal(hit(offset, 1.3).object.name, 'Closet louvers')
  }
  for (const opening of [true, false]) {
    closet.setOpen(opening)
    for (let i = 0; i < 50; i++) {
      closet.update(1 / 60)
      scene.updateMatrixWorld()
      for (const mesh of scene.getObjectByName('Shoe closet').children) {
        if (mesh.isInstancedMesh) mesh.computeBoundingBox()
        bounds.setFromObject(mesh)
        assert.ok(bounds.min.x >= shoeX - layout.closetDepth - 1e-5 && bounds.max.x < shoeX + 0.25)
        assert.ok(bounds.min.z >= shoeZ - 0.901 && bounds.max.z <= shoeZ + 0.901)
        assert.ok(bounds.min.y >= -1e-6 && bounds.max.y <= 2.851)
      }
    }
  }
})

test('five pairs hang in an organizer clear of the floor and side walls', () => {
  const scene = new THREE.Scene()
  const closet = createShoeCloset(scene, shoeX, shoeZ)
  closet.setOpen(true)
  closet.update(1)
  scene.updateMatrixWorld()
  const contents = scene.getObjectByName('Hanging shoe organizer')
  assert.ok(contents.material.isMeshBasicMaterial && contents.material.vertexColors)
  assert.equal(contents.material.map, null)
  const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(-1, 0, 0))
  function depth(offset, height) {
    ray.ray.origin.set(shoeX + 0.8, height, shoeZ + offset)
    return shoeX - ray.intersectObject(contents)[0].point.x
  }
  for (const [height, center] of [[0.61, 0.195], [0.61, -0.195], [1.11, 0.195], [1.445, 0.195], [1.445, -0.195]]) {
    for (const foot of [-1, 1]) assert.ok(depth(center + foot * 0.074, height) < 0.31)
  }
  assert.ok(depth(-0.195, 1.11) > 0.4, 'one cubby stays empty')
  assert.ok(depth(0, 0.32) > 0.44, 'no feet or shelves on the floor')
  for (const side of [-1, 1]) {
    assert.ok(depth(side * 0.56, 1.11) > 0.44, 'open space beside the organizer')
    assert.ok(depth(side * 0.56, 2.015) < 0.25, 'rail spans the closet')
    assert.ok(depth(side * 0.293, 1.88) < 0.23, 'straps run down from the rail')
  }
})

test('each closet submits three batches plus one visible interior, with no texture loads', () => {
  const scene = new THREE.Scene()
  const shoe = createShoeCloset(scene,shoeX,shoeZ)
  const laundry = createLaundryCloset(scene,x,z)
  for (const open of [false,true,false]) {
    for (const unit of [shoe,laundry]) {
      unit.setOpen(open)
      unit.update(1)
    }
    let draws = 0, triangles = 0
    scene.traverseVisible(mesh => {
      if (!mesh.isMesh) return
      assert.equal(mesh.material.map,null)
      assert.equal(mesh.geometry.groups.length,0)
      triangles += mesh.geometry.index.count/3 * (mesh.isInstancedMesh ? mesh.count : 1)
      draws++
    })
    assert.equal(draws,open ? 8 : 6)
    assert.ok(triangles < (open ? 2400 : 1100))
  }
})
