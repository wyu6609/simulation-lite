import * as T from 'three'

// A batch is one rigid piece of the apartment. Bake a soft warm key and
// cool fill into the vertices once. No normal maps, UVs or per-pixel lights.
const solid = new T.MeshBasicMaterial({vertexColors:true})
const cube = new T.BoxGeometry()
const floor = new T.PlaneGeometry().rotateX(-Math.PI/2).translate(0,.5,0)
const ceiling = new T.PlaneGeometry().rotateX(Math.PI/2).translate(0,-.5,0)
const disc = new T.CircleGeometry(1,12)
const pebble = new T.IcosahedronGeometry(1)
const tubes = new Map()
const up = new T.Vector3(0,1,0)
const sunlight = new T.Vector3(-.38,.8,-.49).normalize()
const pigment = new T.Color(), p = new T.Vector3(), normal = new T.Vector3()
const q = new T.Quaternion(), euler = new T.Euler()
const axes = new T.Vector3(), mid = new T.Vector3()
export const wood=0xb4734f, oak=0xdca876, ink=0x303041, white=0xfff9ed, brass=0xe9af64, green=0x4f8371
export function group(parent,name,x=0,y=0,z=0,yaw=0) {
  const g = new T.Group()
  g.position.set(x,y,z)
  g.rotation.y=yaw
  g.name=name
  parent.add(g)
  return g
}

export function batch(parent,name,fixtures) {
  const points=[], colors=[], triangles=[], switches=new Map()
  let light, dim
  function circuit(key,scale=.32) {
    if (key && !switches.has(key)) switches.set(key,[])
    light = switches.get(key)
    dim = scale
  }
  function add(shape,color,x,y,z,w,h,d,rotation) {
    const {position,normal:n}=shape.attributes
    const offset=points.length/3
    if (rotation?.isQuaternion) q.copy(rotation)
    else if (Array.isArray(rotation)) q.setFromEuler(euler.set(...rotation))
    else q.setFromAxisAngle(up,rotation || 0)
    pigment.set(color)
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i)
      const falloff = 1 + .095 * p.y
      p.set(p.x*w,p.y*h,p.z*d).applyQuaternion(q)
      points.push(p.x+x,p.y+y,p.z+z)
      normal.fromBufferAttribute(n,i).applyQuaternion(q)
      const facing = normal.dot(sunlight)
      const tone = (.72 + .15*normal.y + .27*facing)*falloff
      const r=pigment.r*tone, g=pigment.g*tone, b=pigment.b*(tone+.055*(1-facing))
      if(light) light.push(colors.length,r*dim,g*dim,b*Math.min(1,dim+.08))
      colors.push(r,g,b)
    }
    if(shape.index) for(const i of shape.index.array) triangles.push(offset+i)
    else for(let i=0;i<position.count;i++) triangles.push(offset+i)
  }
  function box(c,x,y,z,w,h,d,rotation) { add(cube,c,x,y,z,w,h,d,rotation) }
  // Only the inward face of a floorboard or ceiling is ever visible.
  function slab(c,x,y,z,w,h,d,down=false) { add(down?ceiling:floor,c,x,y,z,w,h,d) }
  function face(c,x,y,z,r) { add(disc,c,x,y,z,r,r,1) }
  function ball(c,x,y,z,w,h=w,d=w,r) { add(pebble,c,x,y,z,w,h,d,r) }
  function cyl(c,x,y,z,r,h,ratio=1,rotation,sides=8) {
    const key = sides+':'+ratio
    if(!tubes.has(key)) tubes.set(key,new T.CylinderGeometry(ratio,1,1,sides))
    add(tubes.get(key),c,x,y,z,r,h,r,rotation)
  }
  function rod(c,a,b,r,sides=5) {
    mid.fromArray(a)
    axes.fromArray(b).sub(mid)
    const h=axes.length()
    mid.addScaledVector(axes,.5)
    cyl(c,mid.x,mid.y,mid.z,r,h,1,q.setFromUnitVectors(up,axes.normalize()),sides)
  }
  function finish() {
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geometry.setIndex(triangles)
    geometry.computeBoundingBox()
    for(const [key,changes] of switches) if(changes.length) fixtures?.bind(key,geometry.attributes.color,changes)
    const mesh=new T.Mesh(geometry,solid)
    mesh.name=name
    mesh.userData.solid=true
    parent.add(mesh)
    return mesh
  }
  return {box,ball,cyl,rod,add,slab,face,circuit,finish}
}

// Flat, feathered footprints give furniture visual weight. Each room shares
// a single transparent draw and requires no texture or shadow camera.
export function shadows(parent) {
  const points=[],colors=[],indices=[]
  function shade(x,z,w,d,y=.004,strength=.32) {
    const i=points.length/3
    for(const scale of [.76,1.16]) for(const [a,b] of [[-1,-1],[-1,1],[1,1],[1,-1]]) {
      points.push(x+a*w*.5*scale,y,z+b*d*.5*scale)
      colors.push(.032,.014,.044,scale<1?strength:0)
    }
    indices.push(i,i+1,i+2,i,i+2,i+3)
    for(let j=0;j<4;j++){
      const a=i+j,b=i+(j+1)%4
      indices.push(a,a+4,b,b,a+4,b+4)
    }
  }
  shade.finish=()=>{
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,4))
    g.setIndex(indices)
    const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}))
    mesh.name='Contact shadows'
    parent.add(mesh)
  }
  return shade
}

export function plant(b,x,y,z,s=1,pot=0xe98564) {
  b.cyl(pot,x,y+.092*s,z,.098*s,.184*s,1.28)
  b.cyl(0x493a37,x,y+.185*s,z,.117*s,.01*s)
  for(let i=0;i<8;i++){
    const a=i*2.4, h=(.1+.014*i)*s
    const dx=Math.sin(a)*s*(.14-.011*i), dz=Math.cos(a)*s*(.14-.011*i)
    b.ball([0x377a5c,0x81a269,0x498674][i%3],x+dx*.62,y+.18*s+h*.68,z+dz*.62,.052*s,h,.058*s,
      [dz*4/s,0,-dx*4/s])
  }
}
export function pane(parent,name,x,y,z,w,h,angle=0) {
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({
    color:0xb8e9f0,transparent:true,depthWrite:false,opacity:.24,side:T.DoubleSide
  }))
  m.name=name
  m.position.set(x,y,z)
  m.rotation.y=angle
  parent.add(m)
  return m
}
