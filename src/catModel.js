import * as THREE from 'three'
import { installCatPicking } from './catPicking.js'

// Ordered by their homes in the apartment. The blaze height, front socks,
// ears and head tilt distinguish the three cats with white paws.
export const coats = [
  { name:'Ninja',    fur:0x57545a, bib:0xfffaf0, eyes:0xbebd8f, blaze:5, cuff:-5.9, size:1,    ear:.072, tilt:-.034 },
  { name:'Snowball', fur:0x908883, bib:0xfffcf5, eyes:0xcbbc91, blaze:3, cuff:-7.3, size:.992, ear:.356, tilt:.035 },
  { name:'Loki',     fur:0x746e68, bib:0xe0d4bf, eyes:0xbbc495, blaze:0, cuff:-4,   size:.942, ear:.155, tilt:-.065 },
  { name:'Shadow',   fur:0x958980, bib:0xfff7e8, eyes:0xb6c38a, blaze:2, cuff:-3.4, size:.964, ear:.045, tilt:-.207 },
]

const { sin, cos, PI, abs } = Math

// Build directly in the final rig's vertex order. One contiguous range per
// bone allows the picker to skip a whole paw, head or tail segment at once.
function catGeometry() {
  const xyz = [], rgb = [], indices = [], joints = [], weights = [], ranges = []
  const point = new THREE.Vector3(), color = new THREE.Color()
  let range
  function part(joint) {
    range = { bone:joint.userData.index, start:indices.length, count:0, bounds:new THREE.Box3() }
    ranges.push(range)
  }
  function vertex(x, y, z, paint) {
    range.bounds.expandByPoint(point.set(x, y, z))
    const index = xyz.length / 3
    xyz.push(x, y, z)
    color.set(paint)
    rgb.push(color.r, color.g, color.b)
    joints.push(range.bone, 0, 0, 0)
    weights.push(255, 0, 0, 0)
    return index
  }
  function tri(a, b, c) {
    indices.push(a, b, c)
    range.count += 3
  }
  // Fan for convex patches, including the irises and each toe pad.
  function patch(paint, points) {
    const start = xyz.length / 3
    for (const p of points) vertex(...p, paint)
    for (let i = 2; i < points.length; i++) tri(start, start+i-1, start+i)
  }
  // Sections run up the Y axis (legs, head), or forward along Z (spine).
  // Each row specifies the axis position, two radii and an optional offset.
  function loft(rows, n, paint, forward = false) {
    let prev
    for (const [at, width, depth, offset = 0] of rows) {
      const ring = []
      for (let i = 0; i < (width ? n : 1); i++) {
        const a = 2*PI*i/n, x = width*sin(a), r = depth*cos(a) + offset
        const y = forward ? -r : at, z = forward ? at : r
        const tint = typeof paint === 'function' ? paint(x,y,z) : paint
        ring.push(vertex(x,y,z,tint))
      }
      if (prev) {
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n
          if (prev.length > 1) tri(prev[i], prev[j], ring[i] ?? ring[0])
          if (ring.length > 1) tri(prev[j] ?? prev[0], ring[j], ring[i])
        }
      }
      prev = ring
    }
  }
  function finish(bones, material) {
    const geo = new THREE.BufferGeometry()
    geo.setIndex(indices)
    geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3))
    geo.setAttribute('color', new THREE.Uint16BufferAttribute(rgb.map(c => Math.round(c * 65535)), 3, true))
    geo.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(joints, 4))
    geo.setAttribute('skinWeight', new THREE.Uint8BufferAttribute(weights, 4, true))
    geo.computeVertexNormals()
    const packed = Int16Array.from(geo.attributes.normal.array, v => Math.round(v * 32767))
    geo.setAttribute('normal', new THREE.BufferAttribute(packed, 3, true))
    const mesh = new THREE.SkinnedMesh(geo, material)
    for (const bone of bones) if (!bone.parent) mesh.add(bone)
    mesh.bind(new THREE.Skeleton(bones))
    mesh.scale.setScalar(.01)
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0,18,0), 56)
    installCatPicking(mesh, ranges)
    return mesh
  }
  return { part, patch, loft, finish }
}

function oval(n, sample) {
  return Array.from({ length:n }, (_, i) => {
    const angle = 2 * PI * i / n
    return sample(cos(angle), sin(angle))
  })
}

function face({ part, patch, loft }, { head, lids, ears, mouth, tongue }, coat, stripe) {
  const { fur, bib, eyes, blaze } = coat
  const ink = 0x29202b
  part(head)
  loft([
    [-6.3,0,0,4.52], [-5.62,3.1,3.85,3.85], [-4.6,5.5,5.62,2.52], [-2.4,7.7,7.1,.9],
    [.3,8.04,7.45], [2.5,7.35,7.1,-.22], [4.7,5.3,5.3,-.65], [6,0,0,-.85],
  ], 16, (x,y,z) => {
    if (z > 2 && ((blaze && abs(x) < 1 && y < blaze) || y < -4)) return bib
    if ((y > 2 && abs(x) < 1) || (abs(x) > 6 && y < 0)) return stripe
    return fur
  })
  loft([[-4.1,0,0,8.1],[-3.48,2.43,.73,7.95],[-2.7,2.52,.73,7.91],[-2.12,0,0,7.9]], 8, bib)
  for (const s of [-1,1]) {
    // A crescent remains visible when the iris contracts into a blink.
    const lid = (u,v) => [s*(3.3 + u), .3 + v, 6.92 - .42*u]
    patch(ink, [lid(-1.64,.13), lid(0,-.37), lid(0,-.67)])
    patch(ink, [lid(1.64,.21), lid(0,-.37), lid(0,-.67)])
    patch(ink, [[0,-3.76,8.67],[s*1.04,-4.26,8.48],[s*1.04,-4.04,8.54]])
    patch(ink, [[s*1.04,-4.26,8.48],[s*1.97,-3.88,8.34],[s*1.04,-4.04,8.54]])
    for (let i = -1; i <= 1; i++) {
      const y = -3.2 + .41*i
      patch(0xf4e5d6, [[s*1.98,y,8.4],[s*2.03,y+.16,8.44],[s*(12.4-abs(i)),y+.53+i*1.38,5.1]])
    }
  }
  patch(ink, [[-.14,-3.03,8.78],[.14,-3.03,8.78],[0,-4.07,8.68]])
  patch(0xbb736e, [[-1.15,-2.35,8.64],[0,-3.27,8.94],[1.15,-2.35,8.64],[0,-2.16,8.62]])
  // Blink the entire eye on one joint. Individual colored insets replace
  // translucent corneas, iris maps and per-frame morph uploads.
  part(lids)
  for (const s of [-1,1]) {
    const eye = (color, z, x, y, w, h, n) => patch(color, oval(n, (u,v) => {
      const dx = s*x + w*u
      return [s*3.3 + dx, y + h*v + s*.085*dx, z - s*.42*dx]
    }))
    eye(ink, 7.02, 0, 0, 1.91, 1.83, 10)
    eye(eyes, 7.08, 0, -.09, 1.66, 1.57, 10)
    eye(0x191623, 7.14, -.06, .04, 1.01, 1.48, 8)
    eye(0xfffefd, 7.2, -.38, .77, .38, .38, 6)
  }
  for (const [i, ear] of ears.entries()) {
    const s = i ? 1 : -1
    part(ear)
    const a = [-3.8,-.6,3.8], b = [3.8,-.6,3.8], c = [0,-2,-3.3], tip = [1.35*s,6.35,-.72]
    patch(fur, [a,b,tip])
    patch(fur, [b,c,tip])
    patch(fur, [c,a,tip])
    patch(stripe, [c,b,a])
    patch(0xd89589, [[-2.36,.66,3.08],[2.36,.66,3.08],[1.18*s,5.31,.12]])
  }
  part(mouth)
  patch(0x4c2331, oval(9, (x,y) => [1.42*x, -.62 + 1.17*y, .07 + .25*y]))
  part(tongue)
  patch(0xfe899b, oval(9, (x,y) => [1.05*x, -.53 + 1.32*y, .34]))
  patch(0xbd526c, [[-.083,.07,.42],[0,-1.28,.42],[.083,.07,.42]])
}

export function buildCat(rig, coat, material) {
  const geometry = catGeometry()
  const { part, patch, loft } = geometry
  const { torso, legs, tail, heart, bones } = rig
  const { fur, bib, name, cuff } = coat
  const stripe = name === 'Ninja' ? fur : 0x524847
  const loki = name === 'Loki'
  const paw = loki ? fur : bib, pad = loki ? 0x79605f : 0xd7979a
  part(torso)
  loft([
    [-21,0,0],[-18,5.5,5.7],[-14,8.3,8.2],[-11,8.85,8.7],[-7,9.1,8.9],
    [-3,8.85,8.8],[1,8.6,8.6],[5,7.85,8.43],[8,7.8,8.57],[12,7.48,8.2],
    [16,5.01,6.38],[18,0,0],
  ], 10, (x,y,z) => {
    if (y < -3 || (z >= 12 && abs(x) < 5 && y < 6)) return paw
    if (abs(x) > 4 && [-14,-7,1,8].includes(z)) return stripe
    return fur
  }, true)
  for (const { front, thigh, shin, foot } of legs) {
    part(thigh)
    const r = front ? 3.5 : 5.33
    loft([[-11,0,0],[-7,r,r],[-1,r,r],[3,0,0]], 5, fur)
    part(shin)
    const sock = front ? cuff : -6
    loft([[-10,0,0],[-8,2.51,2.63],[sock,2.72,2.81],[0,2.96,3.11],[2,0,0]], 5,
      (_,y) => y <= sock ? paw : y === 0 ? stripe : fur)
    part(foot)
    // The front tip makes contact with the sliding doors during scratches.
    loft([[-1.8,0,0],[-1.8,3,3.62],[.23,3.47,4.28],[1.87,2.53,2.87],[2.44,0,0]], 8, paw)
    if (front) {
      patch(pad, oval(7, (u,v) => [u*1.56,-1.86,v*1.12-.08]))
      for (const x of [-1.99,-.69,.69,1.99]) {
        const z = abs(x) > 1 ? 1.87 : 2.56
        patch(pad, oval(6, (u,v) => [x + .56*u,-1.86,z + .65*v]))
      }
    }
  }
  for (const [i, bone] of tail.entries()) {
    part(bone)
    const r = 2.55 - i*.061
    const segment = [[-3.68,r-.061,r-.061],[.76,r,r]]
    if (i === tail.length-1) segment.unshift([-4.52,0,0])
    // Match adjacent ends as the tail turns, including the tight cradle curl.
    loft(segment, 6, (_,__,z) => (i + (z < 0 ? 1 : 0)) % 3 === 0 ? stripe : fur, true)
  }
  face(geometry, rig, coat, stripe)
  part(heart)
  // Pixel steps drawn as horizontal strips instead of individual cubes.
  const bar = (x,y,w) => patch(0xff4169, [[x,y,0],[x+w,y,0],[x+w,y+1.2,0],[x,y+1.2,0]])
  bar(-3,3,2.4)
  bar(.6,3,2.4)
  for (const [i, width] of [7,7,5,3,1].entries()) bar(-.6*width,1.8-1.2*i,1.2*width)
  return geometry.finish(bones, material)
}
