import * as THREE from 'three'
import { layout } from './entryLayout.js'
const kibble = [0x995533, 0xc48349, 0xb56a38, 0x89472b]
const matX = layout.landingLeft + 0.31, matZ = layout.kitchenBack + 0.88
const feederZ = matZ + 0.233, waterZ = matZ - 0.239
const matTop = 0.012
export function createStationFlow(scene) {
  const station = scene.getObjectByName('Cat feeding station')
  const drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial(), 8)
  drops.name = 'Fountain and automatic feeder'
  drops.boundingSphere = new THREE.Sphere(new THREE.Vector3(matX, 0.17, matZ), 0.42)
  drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  for (let i = 0; i < 8; i++) drops.setColorAt(i, new THREE.Color(i < 3 ? 0xd4ffff : kibble[i % 4]))
  station.add(drops)
  const m = new THREE.Matrix4()
  return function update(time, eye) {
    drops.visible = eye.z > layout.kitchenBack - 0.5 && eye.x < layout.landingRight
    if (!drops.visible || !station.visible) return
    for (let i = 0; i < 3; i++) {
      const t = (time * 2.4 + i / 3) % 1
      drops.setMatrixAt(i, m.makeScale(0.0066, 0.008, 0.0066)
        .setPosition(matX + 0.022, matTop + 0.216 - t * 0.062, waterZ))
    }
    let count = 3
    for (let i = 0; i < 5; i++) {
      const t = ((time % 18) - i * 0.16) / 0.19
      if (t < 0 || t > 1) continue
      drops.setMatrixAt(count++, m.makeScale(0.009, 0.007, 0.008)
        .setPosition(matX + 0.019 + 0.094 * t, 0.153 - 0.055 * t * t, feederZ + 0.012 * Math.sin(i)))
    }
    drops.count = count
    drops.instanceMatrix.needsUpdate = true
  }
}
