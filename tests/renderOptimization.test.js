import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { freezeRoomTransforms } from '../src/transformCache.js'
import { createFanRotors } from '../src/fanRotors.js'

test('frozen room transforms preserve moving world transforms and skip static recompositions',()=>{
  const root=new T.Group(), parent=new T.Group(), child=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial())
  const fixed=new T.Group()
  root.add(parent,fixed); parent.add(child)
  parent.position.set(2,3,4); child.position.set(-1,2,3);fixed.position.set(5,1,8)
  const reference=root.clone(true)
  freezeRoomTransforms(root,[parent])
  root.updateMatrixWorld(true); reference.updateMatrixWorld(true)
  assert.deepEqual(child.matrixWorld.elements,reference.children[0].children[0].matrixWorld.elements)
  assert.equal(root.matrixAutoUpdate,false)
  assert.equal(fixed.matrixAutoUpdate,false)
  assert.equal(parent.matrixAutoUpdate,true)
  assert.equal(child.matrixAutoUpdate,true)
  let writes=0
  const compose=fixed.matrix.compose
  fixed.matrix.compose=function(...args){writes++;return compose.apply(this,args)}
  for(let i=0;i<100;i++)root.updateMatrixWorld()
  assert.equal(writes,0)
  parent.rotation.y=reference.children[0].rotation.y=.62
  child.scale.set(2,.7,1);reference.children[0].children[0].scale.copy(child.scale)
  root.updateMatrixWorld(); reference.updateMatrixWorld()
  assert.deepEqual(child.matrixWorld.elements,reference.children[0].children[0].matrixWorld.elements)
  assert.equal(writes,0)
  parent.visible=false;parent.position.x=12;reference.children[0].position.x=12
  root.updateMatrixWorld();reference.updateMatrixWorld()
  parent.visible=true
  assert.deepEqual(child.matrixWorld.elements,reference.children[0].children[0].matrixWorld.elements)
  const later=new T.Object3D();parent.add(later);later.position.x=2
  root.updateMatrixWorld()
  assert.deepEqual(later.getWorldPosition(new T.Vector3()).toArray(),new T.Vector3(2,0,0).applyMatrix4(parent.matrixWorld).toArray())
})

test('five instanced fan rotors retain the old blade positions and share one geometry',()=>{
  const rings=[[-.088,.327,.063,.028],[.147,.348,.066,.028],[.147,.198,.066,.028],[-.1,.109,.04,.109],[.018,.109,.04,.109]]
  const root=new T.Group(), {rotor,rotate}=createFanRotors(root,rings)
  assert.equal(rotor.count,5)
  assert.equal(root.children.length,1)
  assert.equal(rotor.geometry.attributes.position.count,6*24)
  assert.equal(rotor.instanceMatrix.array.length,80)
  const position=rotor.geometry.attributes.position
  const version=position.version
  const matrix=new T.Matrix4(), point=new T.Vector3(), expected=new T.Vector3()
  for(const time of [0,.12,.41,.8,1.29]){
    rotate(time)
    for(let j=0;j<rings.length;j++){
      rotor.getMatrixAt(j,matrix)
      const [x,y,r,z]=rings[j], c=Math.cos(8*time), s=Math.sin(8*time)
      for(let i=0;i<position.count;i++){
        const a=position.getX(i)*r,b=position.getY(i)*r
        expected.set(x+a*c-b*s,y+a*s+b*c,z+position.getZ(i))
        point.fromBufferAttribute(position,i).applyMatrix4(matrix)
        assert.ok(point.distanceTo(expected)<1e-7)
        assert.ok(rotor.boundingSphere.distanceToPoint(point)<1e-7)
      }
    }
  }
  assert.equal(position.version,version)
})

import { createCats } from '../src/cats.js'
import { disposeRooms } from '../src/disposeRooms.js'
import { makeWalker } from '../src/player/walker.js'

test('offscreen resting cats skip pose work, resume immediately, and still react when petted',()=>{
  const scene=new T.Scene(), pets=createCats(scene,()=>.25)
  const cat=pets.cats[0], bone=cat.root.children[0].skeleton.bones[0]
  const eye=new T.Vector3(0,1,1)
  const outside={intersectsSphere(){return false}}, inside={intersectsSphere(){return true}}
  const start=bone.position.clone()
  pets.update(3,3,eye,true,false,outside)
  assert.ok(bone.position.equals(start))
  pets.update(3.01,.01,eye,true,false,inside)
  assert.ok(!bone.position.equals(start))
  pets.update(13,10,eye,true,false,outside)
  cat.pet()
  pets.update(13.1,.1,eye,true,false,outside)
  assert.ok(cat.reacting)
  assert.equal(cat.root.visible,true)
})

test('first-person-only walker omits the unused reflection head',()=>{
  const {root,look}=makeWalker(false)
  assert.equal(root.getObjectByName('Player head'),undefined)
  assert.equal(root.getObjectByName('Player neckline'),undefined)
  assert.ok(root.getObjectByName('Driver full-zip fleece'))
  look(0,1)
})

test('scene disposal releases shared geometry, texture, material and target exactly once',()=>{
  const scene=new T.Scene(), geo=new T.BoxGeometry(), tex=new T.Texture(), target=new T.WebGLRenderTarget(2,2)
  const mat=new T.ShaderMaterial({uniforms:{pictures:{value:[tex,tex]},target:{value:target},reflection:{value:target.texture}}})
  scene.background=tex
  scene.add(new T.Mesh(geo,mat),new T.InstancedMesh(geo,mat,2))
  const seen=new Map()
  for(const resource of [geo,tex,mat,target])resource.addEventListener('dispose',()=>seen.set(resource,(seen.get(resource)||0)+1))
  disposeRooms(scene)
  for(const resource of [geo,tex,mat,target])assert.equal(seen.get(resource),1)
})
