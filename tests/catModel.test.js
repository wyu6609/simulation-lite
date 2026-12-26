import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import { createCats } from '../src/cats.js'
import { hammockPost } from '../src/hammocks.js'

test('each cat needs one mesh for the complete animation and one shared 32px contact map', () => {
  const { cats } = createCats(new THREE.Scene(), () => .6)
  const materials = new Set(), maps = new Set()
  for (const cat of cats) {
    const meshes = []
    cat.root.traverse(node => { if (node.isMesh) meshes.push(node) })
    assert.equal(meshes.length, 2)
    const mesh = meshes.find(m => m.isSkinnedMesh)
    const shadow = meshes.find(m => !m.isSkinnedMesh)
    const { geometry, material, skeleton } = mesh
    assert.equal(geometry.groups.length, 0)
    assert.ok(geometry.index.count <= 3 * 1150)
    assert.ok(geometry.attributes.position.count <= 900)
    assert.equal(material.map, null)
    assert.ok(material.vertexColors)
    materials.add(material)
    maps.add(shadow.material.map)
    const { skinIndex, skinWeight, position, normal } = geometry.attributes
    assert.ok(position.array.every(Number.isFinite) && normal.count === position.count)
    for (let i = 0; i < skinIndex.count; i++) {
      assert.ok(skinIndex.getX(i) < skeleton.bones.length)
      assert.equal(skinWeight.getX(i), 1)
    }
    // The ray picker uses a single bone transform for each triangle.
    const ids = geometry.index.array
    for (let i=0; i < ids.length; i+=3) {
      assert.equal(skinIndex.getX(ids[i]), skinIndex.getX(ids[i+1]))
      assert.equal(skinIndex.getX(ids[i]), skinIndex.getX(ids[i+2]))
    }
    cat.pet()
    cat.meow()
    cat.update(.27, .27)
    assert.ok(cat.reacting)
    assert.ok(skeleton.bones[3].scale.y > .9)
    assert.ok(cat.root.getObjectByName('Mouth').scale.y > .9)
    assert.equal(position.version, 0, 'reactions do not upload replacement mesh data')
  }
  assert.equal(materials.size, 1)
  assert.equal(maps.size, 1)
  const { width, height } = [...maps][0].image
  assert.deepEqual([width,height], [32,32])
})

test('the four cats retain unique coats and eyes, including the solid paws on Loki', () => {
  const { cats } = createCats(new THREE.Scene())
  const colors = new THREE.Color()
  const back = []
  const eyes = { Ninja:0xbebd8f, Snowball:0xcbbc91, Loki:0xbbc495, Shadow:0xb6c38a }
  for (const cat of cats) {
    const mesh = cat.root.getObjectByProperty('isSkinnedMesh', true)
    const { color, skinIndex, position } = mesh.geometry.attributes
    const tone = (bone, where) => {
      for (let i=0; i < skinIndex.count; i++) {
        if (skinIndex.getX(i) === bone && where(position.getX(i), position.getY(i), position.getZ(i))) {
          return colors.fromBufferAttribute(color, i).getHex()
        }
      }
      assert.fail('missing marking on ' + cat.name)
    }
    back.push(tone(0, (x,y) => y > 8 && Math.abs(x) < 1))
    const irises = new Set()
    for (let i=0; i < skinIndex.count; i++) {
      if (skinIndex.getX(i) === 2) irises.add(colors.fromBufferAttribute(color, i).getHex())
    }
    assert.ok(irises.has(eyes[cat.name]))
    const paw = tone(8, (_, y) => y > 1)
    const bridge = tone(1, (x,y,z) => Math.abs(x) < .1 && y > 0 && z > 7)
    assert.equal(paw, bridge)
    assert.equal(paw === back.at(-1), cat.name === 'Loki')
  }
  assert.deepEqual(back, [0x57545a,0x908883,0x746e68,0x958980])
})

test('resting tails curl on the hammock clear of both rails and the support post during pets', () => {
  const { cats } = createCats(new THREE.Scene())
  const point = new THREE.Vector3()
  for (const cat of cats.filter(c => c.hammock)) {
    const { root } = cat
    const mesh = root.getObjectByProperty('isSkinnedMesh', true)
    const post = root.worldToLocal(new THREE.Vector3(hammockPost.x,0,hammockPost.z))
    const { skinIndex } = mesh.geometry.attributes
    const tail = []
    for (let k=0; k<skinIndex.count; k++) {
      if (skinIndex.getX(k) >= 18 && skinIndex.getX(k) < 30) tail.push(k)
    }
    assert.ok(tail.length)
    for (let i=0; i<80; i++) {
      if (i % 32 === 0) cat.pet()
      cat.update(i/10, .1)
      root.updateMatrixWorld(true)
      for (const k of tail) {
        mesh.getVertexPosition(k,point).multiplyScalar(.01)
        const { x, y, z } = point
        assert.ok(Math.hypot(x-post.x,z-post.z)*root.scale.x > .041)
        assert.ok(y >= 0 && Math.abs(z)*root.scale.x < .225 && Math.abs(x)*root.scale.x < .164)
      }
    }
  }
})
