import * as T from 'three'
import { batch } from './batch.js'

// The five rotors use the same six baked blades. Scale only their local XY
// plane so the original blade thickness and vertex lighting are unchanged.
export function createFanRotors(parent,rings) {
  const blades=batch(parent,'Fan rotors')
  for(let i=0;i<6;i++){
    const a=Math.PI*i/3
    blades.box(0x8f8fb9,Math.cos(a)*.448,Math.sin(a)*.448,0,.572,.122,.004,[0,0,a+.38])
  }
  const source=blades.finish()
  parent.remove(source)
  const rotor=new T.InstancedMesh(source.geometry,source.material,rings.length)
  rotor.name=source.name
  rotor.userData.solid=true
  rotor.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const matrix=new T.Matrix4(), scale=new T.Vector3(), point=new T.Vector3()
  const envelope=new T.Box3()
  const positions=source.geometry.attributes.position
  let radius=0
  for(let i=0;i<positions.count;i++)radius=Math.max(radius,Math.hypot(positions.getX(i),positions.getY(i)))
  for(const [x,y,r,z] of rings){
    envelope.expandByPoint(point.set(x-radius*r,y-radius*r,z-.002))
    envelope.expandByPoint(point.set(x+radius*r,y+radius*r,z+.002))
  }
  // The full sweep is larger than the initial, unrotated instance bounds.
  rotor.boundingSphere=envelope.getBoundingSphere(new T.Sphere())
  parent.add(rotor)
  function rotate(time){
    const angle=8*time
    for(let i=0;i<rings.length;i++){
      const [x,y,r,z]=rings[i]
      rotor.setMatrixAt(i,matrix.makeRotationZ(angle).scale(scale.set(r,r,1)).setPosition(x,y,z))
    }
    rotor.instanceMatrix.needsUpdate=true
  }
  rotate(0)
  return {rotor,rotate}
}
