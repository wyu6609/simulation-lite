import * as THREE from 'three'
import { batch, group, white, brass, oak, ink } from './batch.js'
import { layout } from './entryLayout.js'

const sides = [-1, 1]
const plane = new THREE.PlaneGeometry()
const disk = new THREE.CircleGeometry(1, 16)
const glint = new THREE.RingGeometry(.9, 1, 6, 1, 1.66, 1.04)

// Both openings use local +Z toward the hall. All the fittings inside a
// recess share one draw, created the first time the doors start opening.
function shoeRack(root) {
  const { box, ball, rod, add, finish } = batch(root, 'Hanging shoe organizer')
  const levels = [.56, 1.06, 1.395, 1.73]
  box(0x9c8071,0,1.15,-.457,1.68,2.26,.018)
  box(brass,0,2.015,-.234,1.676,.034,.035)
  for (const side of sides) {
    const x = .293 * side
    box(0x854935,x,2.01,-.234,.078,.067,.055)
    for (const end of sides) {
      rod(0x854935,[x,2.01,-.234],[x,1.73,-.234+end*.169],.024,4)
    }
  }
  // Two columns with a deeper lower tier for the tall boots.
  box(0x6f5652,0,1.14,-.416,.79,1.186,.014)
  for (const x of [-.39,0,.39]) box(0xe6ccac,x,1.14,-.234,.013,1.188,.361)
  for (const y of levels) box(0xefd8b7,0,y-.008,-.234,.79,.016,.362)
  function pair(row, side, leather, accent, boot = 0) {
    const y = levels[row]
    for (const foot of sides) {
      const x = side*.195 + foot*.074
      const z = -.234 + foot*.009
      box(accent,x,y+.014,z,.108,.028,.303)
      ball(leather,x,y+.048,z+.015,.071,.043,.164)
      const h = boot || .089
      box(leather,x,y+.027+h/2,z-.067,.104,h,.131)
      box(boot ? ink : accent,x,y+.029+h,z-.067,.083,.008,.109)
      if (!boot) {
        for (let i=0; i<3; i++) add(plane,accent,x,y+.097+i*.009,z,.062,.004,1)
      }
    }
  }
  pair(0,-1,0x93482e,ink,.398)
  pair(0,1,0x494654,ink,.192)
  pair(1,-1,0xc77a4b,0x633927)
  pair(2,-1,white,0x385679)
  pair(2,1,0xd88778,white)
  finish()
}

function washerDryer(root) {
  const { box, add, cyl, finish } = batch(root, 'LG washer and dryer')
  box(ink,0,.039,-.51,.637,.028,.676)
  for (const [bottom,top,y] of [[.053,.91,.467],[1.032,1.914,1.473]]) {
    box(white,0,(bottom+top)/2,-.5065,.686,top-bottom,.715)
    // Opaque glass and a painted highlight avoid sorting transparent layers.
    cyl(0xb9c2cd,0,y,-.128,.274,.046,1,[Math.PI/2,0,0],16)
    add(disk,0x20232f,0,y,-.102,.259,.259,1)
    add(disk,0x516577,0,y,-.099,.183,.183,1)
    add(disk,0x354155,0,y+.018,-.096,.151,.151,1)
    add(glint,0xe5e8ed,0,y,-.093,.231,.231,1)
  }
  add(disk,0xc32758,-.274,1.841,-.146,.028,.028,1)
  box(0xb6b9c3,-.182,.839,-.147,.279,.091,.011)
  add(plane,ink,-.182,.865,-.14,.161,.009,1)
  box(ink,0,.971,-.156,.682,.122,.026)
  for (const y of [.944,.998]) {
    add(disk,0x8bdadc,-.29,y,-.14,.014,.014,1)
    add(plane,0x617081,.068,y,-.14,.116,.029,1)
    for (let i=0; i<5; i++) add(plane,white,-.214+.046*i,y,-.14,.029,.008,1)
  }
  box(oak,0,2.038,-.504,1.09,.032,.73)
  const towels = [0x73998b,0xffebcf,0xe5917b]
  for (const side of sides) {
    for (let i=0; i<3; i++) {
      box(towels[side > 0 ? i : 2-i],side*.228+i*.006,2.084+i*.062,-.414,.388,.061,.427)
    }
  }
  finish()
}

// The track, hinges and pulls are identical except for the number of folds,
// their dimensions and their finish. Each moving part uses a single draw.
function foldingCloset(root, { label, width, depth, leaf, perSide, duration, angle, handle, contents, build }) {
  const wood = label === 'Laundry'
  const finish = wood ? oak : white
  const frame = batch(root, label + ' trim')
  const post = width/2 - perSide*leaf
  frame.box(0x73605a,0,1.17,-depth+.01,width,2.34,.02)
  frame.box(finish,0,.0125,-depth/2+.01,width,.025,depth+.02)
  frame.box(finish,0,2.319,-depth/2+.01,width,.042,depth+.02)
  for (const side of sides) {
    frame.box(finish,side*(width-post)/2,1.162,-depth/2+.01,post,2.276,depth+.02)
  }
  frame.box(0xf8eada,0,2.595,-.06,width,.51,.12)
  if (wood) frame.box(0xf8eada,-.64,1.425,-.06,.08,2.85,.12)
  frame.finish()
  const inside = group(root, contents)
  function instances(name, count, draw) {
    const b = batch(root, label + ' ' + name)
    draw(b)
    const source = b.finish()
    root.remove(source)
    const mesh = new THREE.InstancedMesh(source.geometry,source.material,count)
    mesh.name = source.name
    mesh.userData.solid = true
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0,1.17,.12),1.56)
    root.add(mesh)
    return mesh
  }
  const leaves = instances('louvers',2*perSide,({box,add}) => {
    const recess = leaf - (wood ? .061 : .04)
    box(wood ? 0xa56d46 : 0xb7aca0,0,1.162,0,leaf-.002,2.265,.018)
    for (const side of sides) {
      add(plane,finish,side*(leaf+recess)/4,1.162,.018,(leaf-recess)/2-.002,2.264,1)
    }
    for (const y of [.082,1.068,2.242]) add(plane,finish,0,y,.018,recess,.1,1)
    // Each slat only needs its outward face. The solid door closes the gaps.
    for (const [lo,hi,n] of [[.132,1.018,10],[1.118,2.192,12]]) {
      const step = (hi-lo)/n
      for (let i=0; i<n; i++) add(plane,wood ? 0xe9ac70 : 0xfff8ec,0,lo+(i+.5)*step,.017,recess,.91*step,1,[-.15,0,0])
    }
  })
  const pulls = instances('pulls',2,({box}) => {
    if (wood) {
      for (const y of [.998,1.138]) box(0x855639,0,y,.035,.025,.024,.046)
      box(0xffcf74,0,1.068,.058,.023,.18,.021)
    } else {
      box(0x976442,0,1.068,.025,.022,.026,.024)
      box(brass,0,1.068,.042,.046,.046,.016)
    }
  })
  const matrix = new THREE.Matrix4(), offset = new THREE.Matrix4()
  let open = false, progress = 0
  function fold() {
    inside.visible = progress > 0
    if (inside.visible && !inside.children.length) {
      build(inside)
      inside.updateWorldMatrix(true,true)
    }
    const rotation = angle * THREE.MathUtils.smoothstep(progress,0,1)
    const span = leaf*Math.cos(rotation)
    const out = (wood ? .024 : .008) + leaf*Math.sin(rotation)/2
    for (const [i,side] of sides.entries()) {
      for (let j=0; j<perSide; j++) {
        const x = side*(leaf*perSide - (j+.5)*span)
        matrix.makeRotationY(side*(j%2 ? -rotation : rotation)).setPosition(x,0,out)
        leaves.setMatrixAt(i*perSide+j,matrix)
      }
      pulls.setMatrixAt(i,matrix.multiply(offset.makeTranslation(-side*handle,0,0)))
    }
    leaves.instanceMatrix.needsUpdate = true
    pulls.instanceMatrix.needsUpdate = true
  }
  fold()
  return {
    get open() { return open },
    setOpen(value) { open = value },
    update(dt) {
      if (progress === Number(open)) return
      progress = THREE.MathUtils.clamp(progress + (open ? dt : -dt)/duration,0,1)
      fold()
    },
  }
}

export function createShoeCloset(scene,x,z) {
  return foldingCloset(group(scene,'Shoe closet',x,0,z,Math.PI/2), {
    label:'Closet', width:1.8, depth:layout.closetDepth, leaf:.207, perSide:4,
    duration:.68, angle:1.405, handle:.052, contents:'Shoe collection', build:shoeRack,
  })
}

export function createLaundryCloset(scene,x,z) {
  return foldingCloset(group(scene,'Laundry closet',x,0,z,-Math.PI/2), {
    label:'Laundry', width:layout.laundryWidth, depth:1.06, leaf:.274, perSide:2,
    duration:.7, angle:1.46, handle:.114, contents:'Laundry stack', build:washerDryer,
  })
}
