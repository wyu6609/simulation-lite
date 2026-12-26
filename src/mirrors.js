import * as THREE from 'three'
import { batch, group, brass, white } from './batch.js'


function medicineCabinet(parent) {
  const door = group(parent,'Medicine cabinet',7.216,1.645,5.315)
  const b = batch(door,'Cabinet door')
  b.box(white,-.238,0,0,.476,.984,.018)
  b.box(brass,-.459,0,.029,.015,.126,.042)
  for (const side of [-1,1]) b.box(brass,-.004,side*.358,0,.016,.064,.025)
  b.finish()
  door.updateWorldMatrix(true,true)
  const shelves = new THREE.Box3(new THREE.Vector3(6.732,1.15,5.17),new THREE.Vector3(7.222,2.14,5.343))
  const panel = new THREE.Box3(new THREE.Vector3(-.476,-.492,-.011),new THREE.Vector3(0,.492,.052))
  const aim = new THREE.Ray(), localRay = new THREE.Ray(), inverse = new THREE.Matrix4()
  const open = {id:'cabinet',label:'Open cabinet'}, close = {id:'cabinet',label:'Close cabinet'}
  let opened=false, progress=0
  return {
    door,
    nearby({x,y,z,pitch,yaw},ray) {
      if (x<5.3 || z<5.33 || Math.hypot(x-6.98,z-5.315)>1.58) return null
      if (!ray) {
        aim.origin.set(x,y,z)
        aim.direction.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))
        ray=aim
      }
      // The exposed shelves and the swinging panel are both clickable.
      if (!ray.intersectsBox(shelves)) {
        inverse.copy(door.matrixWorld).invert()
        if (!localRay.copy(ray).applyMatrix4(inverse).intersectsBox(panel)) return null
      }
      return opened ? close : open
    },
    toggle() { opened=!opened },
    update(dt,instant) {
      const next = instant ? Number(opened) : THREE.MathUtils.clamp(progress+(opened?1:-1)*dt/.42,0,1)
      if (progress===next) return
      progress=next
      door.rotation.y=1.52*THREE.MathUtils.smoothstep(progress,0,1)
      door.updateWorldMatrix(true,true)
    },
  }
}

function glass(parent,name,x,y,z,angle,width,height) {
  const pane=new THREE.Mesh(new THREE.PlaneGeometry(width,height),
    new THREE.MeshBasicMaterial({color:0xb8cbd2}))
  pane.name=name
  pane.position.set(x,y,z)
  pane.rotation.y=angle
  parent.add(pane)
  return pane
}

export function createMirrors(scene) {
  const bathroom=scene.getObjectByName('Bathroom') ?? scene
  const cabinet=medicineCabinet(bathroom)
  const vanity=glass(bathroom,'Vanity mirror',7.246,1.635,5.87,-Math.PI/2,1.21,1.1)
  const side=glass(cabinet.door,'Cabinet mirror',-.238,0,.011,0,.456,.963)
  return {cabinet,update(){},invalidate(){},dispose(){
    for (const pane of [vanity,side]) {
      pane.geometry.dispose()
      pane.material.dispose()
      pane.removeFromParent()
    }
  }}
}