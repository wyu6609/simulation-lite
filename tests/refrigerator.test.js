import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { createRefrigerator, fridge } from '../src/refrigerator.js'

const front = { x: fridge.x, y: 1.62, z: fridge.z - 1.23, yaw: Math.PI, pitch: -0.12 }

test('both French doors open around their hinges, with bins and photographs attached', () => {
  const unit = createRefrigerator(new THREE.Scene())
  assert.equal(unit.root.getObjectByName('Modeled groceries'),undefined)
  const { doors, root, light } = unit
  assert.equal(doors.length, 2)
  assert.ok(doors.every(door => door.parent === root && door.children.length === 1))
  const { shelves } = unit
  assert.ok(shelves.getObjectByName('Modeled groceries'))
  assert.ok(doors.every(door => door.children.length === 2))
  assert.equal(shelves.visible, false)
  assert.equal(light.value, 0)
  assert.equal(unit.nearby(front).label, 'Open refrigerator')
  assert.ok(unit.toggle(front))
  unit.update(0.275, front)
  assert.ok(unit.progress > 0 && unit.progress < 1)
  assert.ok(shelves.visible && light.value > 0)
  assert.ok(doors[0].rotation.y > 0 && doors[1].rotation.y < 0)
  assert.ok(unit.obstacles.every(o => o.d > 0.3))
  unit.update(1, front)
  assert.equal(unit.progress, 1)
  assert.equal(unit.nearby(front).label, 'Close refrigerator')
  assert.ok(Math.abs(doors[0].rotation.y - Math.PI / 2) < 1e-6)
  assert.ok(unit.toggle(front))
  unit.update(1, front)
  assert.equal(unit.progress, 0)
  assert.equal(shelves.visible, false)
  assert.equal(light.value, 0)
})

test('doors close automatically on leaving and never open through the viewer', () => {
  const unit = createRefrigerator(new THREE.Scene())
  const near = { ...front, z: fridge.z - 0.31 }
  const away = { ...front, z: fridge.z - 2.7 }
  assert.equal(unit.nearby(near).label, 'Open refrigerator')
  assert.equal(unit.toggle(near), false)
  assert.equal(unit.nearby({ ...front, yaw: 0 }), null)
  assert.equal(unit.nearby(away), null)
  assert.ok(unit.toggle(front))
  unit.update(0, front, true)
  assert.equal(unit.progress, 1)
  unit.update(1, near)
  assert.equal(unit.progress, 1)
  assert.equal(unit.toggle(near), false)
  unit.update(1, away)
  assert.equal(unit.open, false)
  assert.equal(unit.progress, 0)
  assert.equal(unit.nearby(front).label, 'Open refrigerator')
  // Tap any part of the real refrigerator with the mobile aiming ray.
  const ray = new THREE.Ray(new THREE.Vector3(front.x, front.y, front.z), new THREE.Vector3(0, 0, 1))
  assert.equal(unit.nearby({ ...front, yaw: 0 }, ray).label, 'Open refrigerator')
})

test('the interaction prompt survives close approaches, freezer aim, and oblique views', () => {
  const unit = createRefrigerator(new THREE.Scene())
  const close = { ...front, z: fridge.z - 0.31 }
  assert.equal(unit.nearby(close).label, 'Open refrigerator')
  assert.equal(unit.nearby({ ...front, pitch: -0.75 }).label, 'Open refrigerator')
  assert.equal(unit.nearby({ ...front, x: fridge.x + 0.62 }).label, 'Open refrigerator')
  assert.equal(unit.nearby({ ...front, z: fridge.z - 2.1 }).label, 'Open refrigerator')
  assert.ok(unit.activate(close, []))
  assert.ok(close.z < fridge.z - 0.69)
  unit.update(1, close)
  assert.equal(unit.progress, 1)
  assert.equal(unit.nearby(close).label, 'Close refrigerator')
  assert.ok(unit.activate(close, []))
  unit.update(1, close)
  assert.equal(unit.progress, 0)
  const blocked = { ...front, z: fridge.z - 0.31 }
  assert.equal(unit.activate(blocked, [{ x: fridge.x, z: fridge.z - 0.94, w: 1, d: 0.45 }]), false)
  assert.equal(unit.open, false)
})

test('the first opening stocks the shelves once and fades the local lamp without extra scene lights', () => {
  const scene = new THREE.Scene(), unit = createRefrigerator(scene)
  const panel = unit.doors[0].children[0]
  assert.equal(scene.getObjectByName('Modeled groceries'), undefined)
  unit.toggle(front)
  unit.update(.1, front)
  const groceries = scene.getObjectByName('Modeled groceries')
  const dim = groceries.material.color.r
  assert.ok(unit.light.value > 0 && unit.light.value < .22)
  assert.notEqual(panel.material, groceries.material)
  for (const door of unit.doors) assert.equal(door.children[1].material, groceries.material)
  unit.update(1, front)
  assert.ok(groceries.material.color.r > dim)
  for (const open of [true, false, true]) {
    if (open !== unit.open) unit.toggle(front)
    unit.update(1, front)
    assert.equal(unit.light.value, open ? .22 : 0)
    assert.equal(unit.shelves.visible, open)
    assert.equal(scene.getObjectByName('Modeled groceries'), groceries)
    assert.equal(scene.getObjectByProperty('isLight', true), undefined)
    let calls = 0, triangles = 0, bytes = 0
    unit.root.traverseVisible(mesh => {
      if (!mesh.isMesh) return
      const { index, attributes } = mesh.geometry
      assert.ok(mesh.material.isMeshBasicMaterial && !mesh.material.map)
      assert.ok(index.array.every(i => i < attributes.position.count))
      assert.ok(attributes.position.array.every(Number.isFinite))
      calls++
      triangles += index.count / 3
      for (const attr of [index, ...Object.values(attributes)]) bytes += attr.array.byteLength
    })
    assert.equal(calls, open ? 6 : 3)
    assert.ok(triangles <= (open ? 2800 : 600))
    assert.ok(bytes < (open ? 160 : 30) * 1024)
  }
})
