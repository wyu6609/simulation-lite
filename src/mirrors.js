import * as THREE from 'three'
import { batch, group, brass, white } from './batch.js'
import { bathroomDoorX } from './pocket.js'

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
  const target = new THREE.WebGLRenderTarget(1,1)
  target.texture.repeat.x=-1
  target.texture.offset.x=1
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(width,height),
    new THREE.MeshBasicMaterial({map:target.texture,color:0xf0f9ff}))
  pane.name=name
  pane.position.set(x,y,z)
  pane.rotation.y=angle
  pane.visible=false
  parent.add(pane)
  const face={pane,target,center:new THREE.Vector3(),w:width/2,h:height/2,last:-Infinity}
  target.addEventListener('dispose',()=>{ face.last=-Infinity })
  return face
}

// Project both edges to each intervening jamb. A closed pocket door blocks
// all exterior views, but the mirrors still work inside the bathroom.
function through(eye,center,dx,dz,wall,from,to) {
  if (eye.x>=wall) return true
  const x=center.x-eye.x,z=center.z-eye.z
  const a=eye.z+(wall-eye.x)*(z-dz)/(x-dx)
  const b=eye.z+(wall-eye.x)*(z+dz)/(x+dx)
  return to>from && Math.max(a,b)>from && Math.min(a,b)<to
}

function visible(face,eye,frustum,edge) {
  const {pane,center,w,h}=face
  pane.updateWorldMatrix(true,false)
  center.setFromMatrixPosition(pane.matrixWorld)
  const m=pane.matrixWorld.elements
  const dx=w*m[0],dz=w*m[2]
  if ((eye.x-center.x)*m[8]+(eye.z-center.z)*m[10]<.025) return false
  if (!through(eye,center,dx,dz,bathroomDoorX,5.47,edge) ||
      !through(eye,center,dx,dz,3.45,4.62,6.38)) return false
  for (const plane of frustum.planes) {
    const n=plane.normal
    if (plane.distanceToPoint(center)<-Math.abs(dx*n.x+dz*n.z)-h*Math.abs(n.y)) return false
  }
  return true
}

// Reflect the eye in the pane, then fit an asymmetric frustum to its rim.
// The pane is the near plane, so the case and backing never hide the view.
function aim(camera,eye,{pane,center,w,h}) {
  const m=pane.matrixWorld.elements
  const dx=eye.x-center.x,dz=eye.z-center.z
  const distance=dx*m[8]+dz*m[10], u=dx*m[0]+dz*m[2], v=center.y-eye.y
  camera.position.set(eye.x-2*distance*m[8],eye.y,eye.z-2*distance*m[10])
  camera.rotation.y=Math.atan2(m[8],m[10])+Math.PI
  camera.near=distance
  camera.far=24
  camera.projectionMatrix.makePerspective(u-w,u+w,v+h,v-h,distance,camera.far)
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
}

export function createMirrors(scene) {
  const bathroom=scene.getObjectByName('Bathroom') ?? scene
  const panel=scene.getObjectByName('Bathroom door')
  const cabinet=medicineCabinet(bathroom)
  const vanity=glass(bathroom,'Vanity mirror',7.246,1.635,5.87,-Math.PI/2,1.21,1.1)
  const side=glass(cabinet.door,'Cabinet mirror',-.238,0,.011,0,.456,.963)
  const faces=[vanity,side], reflected=new THREE.PerspectiveCamera()
  reflected.layers.enable(1)
  const frustum=new THREE.Frustum(), vp=new THREE.Matrix4()
  const skip=faces.map(f=>f.pane), restore=[]
  scene.traverse(object=>{
    if (['Hudson','Contact shadows','Window weather'].includes(object.name)) skip.push(object)
  })
  function update(renderer,camera,now,tier=0) {
    const eye=camera.position
    if (!bathroom.visible || (eye.x>=3.45 && eye.z<=4.35)) {
      vanity.pane.visible=side.pane.visible=false
      return
    }
    camera.updateWorldMatrix(true,false)
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const edge=6.4075+(panel?.position.z ?? 0)
    const span=[128,160,192,256][tier] ?? 128
    const period=tier<1 ? 125 : tier===1 ? 100 : 1000/12
    // Stagger the two captures. Neither can starve if both are in view.
    let due
    for (const face of faces) {
      const seen=visible(face,eye,frustum,edge)
      face.pane.visible=seen && face.last!==-Infinity
      if (seen && now-face.last>=period-.01 && (!due || face.last<due.last)) due=face
    }
    if (!due) return
    due.target.setSize(due===side ? span/2 : span,span)
    aim(reflected,eye,due)
    const previous=renderer.getRenderTarget()
    try {
      for (const object of skip) if (object.visible) {
        restore.push(object)
        object.visible=false
      }
      renderer.setRenderTarget(due.target)
      renderer.render(scene,reflected)
      due.last=now
    } finally {
      renderer.setRenderTarget(previous)
      for (const object of restore) object.visible=true
      restore.length=0
    }
    due.pane.visible=true
  }
  // A restored WebGL context still owns the same cabinet and mirror meshes.
  // Refill the two lost image buffers on the next visible frames.
  function invalidate() {
    for (const face of faces) {
      face.last=-Infinity
      face.pane.visible=false
      face.target.dispose()
    }
  }
  function dispose() {
    for (const face of faces) {
      face.target.dispose()
      face.pane.geometry.dispose()
      face.pane.material.dispose()
      face.pane.removeFromParent()
    }
  }
  return { cabinet,update,invalidate,dispose }
}
