import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createCompanion, kitchenCompanion } from '../src/companion.js'
import { islandSeat, laptop, typingActivity } from '../src/island.js'

test('both hands alternate four fingertips on the key plane, then clear it when looking at Snowball', () => {
  const scene = new T.Scene(), tick = createCompanion(scene)
  const hands = scene.getObjectsByProperty('name', 'Companion hand')
  assert.equal(hands.length, 2)
  const contacts = [new Set(), new Set()]
  const point = new T.Vector3()
  for (let i = 0; i < 414; i++) {
    const time = i / 30
    tick(time)
    scene.updateMatrixWorld()
    for (const [side, hand] of hands.entries()) {
      const position = hand.geometry.attributes.position
      for (let j = 0; j < position.count; j++) {
        point.fromBufferAttribute(position, j).applyMatrix4(hand.matrixWorld).sub(laptop)
        const gap = point.y - .020
        assert.ok(gap > -.0001)
        if (!typingActivity(time)) assert.ok(gap > .002)
        if (gap >= .0003) continue
        assert.ok(Math.abs(point.x) <= .15 && Math.abs(point.z - .044) <= .0595)
        contacts[side].add(j)
      }
    }
  }
  assert.deepEqual(contacts.map(digits => digits.size), [4, 4])
  function gaze(time) {
    tick(time)
    const neck = scene.getObjectByName('passenger-face').parent
    neck.updateWorldMatrix(true, false)
    return new T.Vector3(-1, 0, 0).transformDirection(neck.matrixWorld)
  }
  const typing = gaze(1)
  assert.ok(typing.z > .68 && typing.y < -.4)
  assert.ok(gaze(8.4).x > .42)
  assert.ok(gaze(11).dot(typing) > .99)
})

test('a visible typist greets on tap, reuses one pixel heart and fits the phone budget', () => {
  const scene = new T.Scene(), tick = kitchenCompanion(scene)
  const anchor = scene.getObjectByName('Companion')
  const visitor = new T.Vector3(islandSeat.x, 1.39, islandSeat.z - 1)
  const ray = new T.Ray(visitor, new T.Vector3(0, 0, 1))
  anchor.visible = false
  assert.equal(tick.pick(ray), Infinity)
  assert.equal(tick(0), false)
  assert.equal(anchor.children.length, 0)
  anchor.visible = true
  assert.ok(Number.isFinite(tick.pick(ray)))
  tick(1)
  tick.react(visitor)
  tick(1.5)
  const heart = scene.getObjectByName('Companion pixel heart')
  assert.ok(heart.visible && heart.scale.x > .5)
  let calls = 0, triangles = 0
  scene.traverseVisible(mesh => {
    if (!mesh.isMesh) return
    calls++
    triangles += mesh.geometry.index.count / 3
    assert.ok(mesh.material.isMeshBasicMaterial && !mesh.material.map)
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
  })
  assert.ok(calls <= 11 && triangles <= 4000)
  tick(3)
  assert.equal(heart.visible, false)
  tick.react(visitor)
  tick(3.5)
  assert.ok(heart.visible)
  assert.equal(scene.getObjectsByProperty('name', 'Companion pixel heart').length, 1)
})
