import * as T from 'three'
import { makeCompanionHeart, companionPicker } from './companionReaction.js'
import { islandSeat, laptop, islandCat, islandGlance, typingPause, typingActivity, stoolFootrest } from './island.js'

const { PI, sin, cos, abs } = Math
const { clamp, lerp, smoothstep } = T.MathUtils
const vec = (...args) => new T.Vector3(...args)
const scale = .964, skin = 0xf0af8c, ivory = 0xfff2de, camel = 0xba825b, gold = 0xffcb70

// Geometry is authored in millimetres relative to each animated joint. Bake
// the key light, contact shadows and trim into one RGB attribute per batch.
function batch(parent, material, name, draw) {
  const positions = [], colors = [], indices = [], paint = new T.Color()
  function point(x, y, z, color, shade = 1) {
    paint.setHex(color).multiplyScalar(shade)
    colors.push(paint.r, paint.g, paint.b)
    positions.push(.001 * x, .001 * y, .001 * z)
  }
  function strip(rows, count, sample, closed = true) {
    const start = positions.length / 3
    // A final ring may taper down to a point. Form a fan at that cap.
    function separate(i, j) {
      return positions[i * 3] !== positions[j * 3] || positions[i * 3 + 1] !== positions[j * 3 + 1] ||
        positions[i * 3 + 2] !== positions[j * 3 + 2]
    }
    for (let j = 0; j < rows.length; j++) {
      for (let k = 0; k < count; k++) {
        const u = k / (closed ? count : count - 1)
        sample(rows[j], u, cos(u * 2 * PI), sin(u * 2 * PI))
      }
      if (j === 0) continue
      for (let k = closed ? 0 : 1; k < count; k++) {
        const a = start + count * (j - 1)
        const i = a + ((k + count - 1) % count), b = a + k
        if (separate(i, b)) indices.push(i, b, i + count)
        if (separate(i + count, b + count)) indices.push(b, b + count, i + count)
      }
    }
    return [start, positions.length / 3]
  }
  function loft(color, rows, n = 10) {
    return strip(rows, n, ([y, rx, rz, x = 0, z = 0, shade = 1], u, c, s) => {
      point(x - rx * c, y, z + rz * s, color, shade * (.83 + .13 * c + .12 * s))
    })
  }
  draw({ point, strip, loft })
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Uint8BufferAttribute(colors.map(c => Math.round(255 * Math.min(1, c))), 3, true))
  geometry.setIndex(indices)
  const mesh = new T.Mesh(geometry, material)
  mesh.name = name
  parent.add(mesh)
  return mesh
}

// The seated legs never move. Sweep each trouser from the hip over the
// knee to the cuff, and share one draw with both feet and the waistband.
function seated({ point, strip, loft }) {
  loft(camel, [
    [-94, 65, 119, 15, 0, .46], [-64, 106, 163, 9, 0, .65], [-2, 119, 171, 6],
    [72, 114, 160, -7], [112, 106, 142, -20], [149, 102, 139, -29],
    [149, 63, 92, -29, 0, .65],
  ], 14)
  loft(0x724028, [[115, 108, 144, -21], [138, 106, 142, -27]], 14)
  loft(gold, [[115, 6, 22, -130], [138, 6, 22, -130]], 6)
  const rail = 1000 * Math.sqrt(stoolFootrest.radius ** 2 - .075 ** 2)
  const top = 1000 * (stoolFootrest.y + .866 * stoolFootrest.tube - islandSeat.y)
  for (const side of [-1, 1]) {
    strip([
      [40, 8, 78, 65, 67, 1.5], [-55, -15, 82, 89, 84, 1.28], [-180, -67, 92, 78, 76, 1.16],
      [-300, -124, 103, 69, 67, 1.1], [-356, -149, 106, 67, 62, .9],
      [-381, -168, 107, 65, 61, .4], [-387, -188, 107, 61, 59, -.14],
      [-369, -219, 105, 56, 56, -.6], [-312, -274, 101, 63, 59, -.74],
      [-215, -383, 81, 54, 49, -.74], [-173, -424, 73, 53, 46, -.74],
      [-169, -428, 72, 56, 47, -.74, .74], [-150, -447, 71, 55, 46, -.74],
      [-150, -447, 71, 24, 22, -.74, .4],
    ], 9, ([x, y, z, depth, width, angle, shade = 1], u, c, s) => {
      point(x - c * depth * cos(angle), y + c * depth * sin(angle), z * side + s * width,
        camel, shade * (.76 + .2 * c + .12 * s))
    })
    strip([
      [-13, 123, -48, 157, 22], [-26, 102, -63, 138, 24], [-44, 87, -82, 116, 23],
      [-45, 67, -106, 85, 26], [-39, 51, -120, 57, 29], [-25, 46, -111, 36, 30],
      [-15, 37, -70, 22, 32], [0, 33, -27, 12, 36], [12, 30, 0, .6, 38],
      [34, 24, 29, 2, 39], [67, 18, 66, 5, 26], [73, 11, 73, 11, 0],
    ], 8, ([toe, high, heel, low, width], u, c, s) => {
      const f = (1 - c) / 2
      point(-rail - lerp(toe, heel, f), top + lerp(high, low, f),
        75 * side + width * s, skin, .74 + .16 * c + .08 * s)
    })
  }
}

function blouse({ loft }) {
  loft(ivory, [
    [103, 74, 105, -7, 0, .61], [171, 96, 125, -8], [236, 86, 111, -12, 0, .88],
    [285, 90, 116, -14], [342, 112, 134, -16], [371, 108, 139, -16, 0, .8],
    [372, 113, 145, -16], [405, 100, 155, -7], [420, 91, 159, -5],
    [420, 79, 147, -5, 0, .72],
  ], 14)
  loft(skin, [
    [399, 87, 151, -6, 0, .88], [441, 71, 151, -5], [467, 58, 132, -4],
    [490, 43, 70, -1], [509, 36, 42, 0, 0, .84], [575, 36, 37, 0, 0, .53],
  ], 12)
  loft(gold, [[469, 60, 82, -5], [473, 59, 82, -5]], 12)
  loft(gold, [[450, 0, 0, -76], [458, 6, 6, -73], [471, 1, 1, -64]], 6)
}

function upperArm({ loft }) {
  loft(skin, [[-308, 0, 0], [-292, 24, 24], [-247, 28, 27], [-138, 34, 31],
    [-60, 40, 38], [-9, 49, 47], [20, 40, 37], [38, 13, 13], [39, 0, 0]], 8)
  loft(ivory, [[-140, 33, 32], [-138, 45, 43], [-79, 48, 46, 0, 0, .79],
    [-78, 52, 50], [-19, 55, 53], [-18, 41, 41]], 8)
}

function forearm({ loft }) {
  loft(skin, [[-261, 8, 12], [-245, 17, 21], [-168, 21, 23], [-72, 30, 28],
    [-12, 26, 25], [10, 22, 21], [21, 0, 0]], 8)
}

// Only the small pads move. Upload the changing fingertip positions in
// place so both hands can use the same simple shader as the room.
function makeHand(wrist, material, side) {
  const digits = []
  const hand = batch(wrist, material, 'Companion hand', ({ loft }) => {
    loft(skin, [[14, 8, 13], [0, 16, 21], [-40, 15, 34], [-72, 12, 35], [-86, 4, 27]], 8)
    loft(skin, [[-25, 12, 13, 4, -21], [-50, 11, 11, 13, -36], [-77, 8, 8, 18, -44], [-84, 0, 0, 19, -44]], 6)
    if (side > 0) loft(gold, [[4, 19, 24], [10, 19, 24]], 10)
    for (const [z, tip, spread] of [[-24, 150, -4], [-8, 156, -1], [8, 150, 2], [24, 136, 5]]) {
      const [start, end] = loft(skin, [
        [-74, 8, 8, 0, z], [-91, 8, 8, -2, z], [-tip + 24, 7, 7, 5, z + spread],
        [-tip + 5, 5.8, 6, 20, z + spread], [-tip, 0, 0, 21, z + spread],
      ], 6)
      digits.push({ start, end, tip })
    }
  })
  hand.scale.z = side
  const position = hand.geometry.attributes.position.setUsage(T.DynamicDrawUsage)
  const base = position.array.slice()
  const weights = new Float32Array(position.count)
  for (const { start, end, tip } of digits) {
    for (let i = start; i < end; i++) weights[i] = smoothstep(-position.getY(i), .076, tip * .001 - .005)
  }
  return function curl(finger, press, time) {
    for (let k = 0; k < digits.length; k++) {
      const loose = .08 + .05 * sin(2.1 * time + k + side)
      const amount = lerp(loose, k === finger ? 1 : abs(k - finger) === 1 ? .21 : .04, press)
      const { start, end } = digits[k]
      for (let i = start; i < end; i++) {
        position.setX(i, base[3 * i] + .011 * weights[i] * amount)
        position.setY(i, base[3 * i + 1] + .004 * weights[i] ** 2 * amount)
      }
    }
    position.needsUpdate = true
  }
}

function portrait({ strip, point, loft }) {
  // Cheeks and brow use the same ellipse as the features below. Narrower
  // rings below the cheeks define the jaw without a separate chin.
  strip([
    [-101, 0, 0, 31], [-96, 23, 29, 30], [-82, 53, 52, 57], [-62, 67, 65, 68],
    [-45, 76, 74, 74], [-26, 82, 80, 79], [0, 84, 81, 82], [28, 86, 83, 82],
    [66, 77, 79, 84], [94, 51, 65, 84], [109, 0, 0, 84],
  ], 20, ([y, depth, width, x], u, c, s) => {
    const blush = y === -26 && c > .5 && abs(s) > .45
    point(x - c * depth, y, s * width, blush ? 0xef8d77 : skin, (.82 + .16 * c + .07 * s) * (y < -80 ? .81 : 1))
  })
  loft(0xe89779, [[-43, 0, 0, -1], [-36, 9, 10, -4], [-29, 6, 7, -5], [4, 2, 4, -1]], 6)
  for (const side of [-1, 1]) {
    loft(skin, [[-45, 0, 0, 73, 82 * side], [-31, 13, 10, 75, 82 * side],
      [-11, 15, 13, 76, 81 * side], [4, 0, 0, 79, 81 * side]], 6)
    loft(gold, [[-51, 0, 0, 68, 89 * side], [-44, 7, 7, 68, 89 * side], [-37, 0, 0, 68, 89 * side]], 6)
  }
  for (const side of [-1, 1]) {
    loft(0x593632, [[-112, 0, 0, 33, 77 * side], [-61, 8, 8, 21, 82 * side],
      [-15, 12, 10, 18, 78 * side], [31, 17, 12, 19, 70 * side],
      [61, 22, 15, 14, 52 * side], [84, 13, 18, 12, 28 * side], [97, 0, 0, 44, 0]], 6)
  }
}

function expression(face, material) {
  const blink = [], smile = [], follow = []
  const lock = [], direction = vec(), inverse = new T.Quaternion()
  const mesh = batch(face, material, 'Companion expression', ({ point, strip }) => {
    // Conform the small eye and mouth patches to the front of the head.
    function paint(y, z, offset, color, lid = 0, grin = 0, look = 0) {
      const x = y < -46 ? 68 - 67 * Math.sqrt(1 - (z / 65) ** 2) : 82 - 84 * Math.sqrt(1 - (z / 81) ** 2)
      point(x - offset, y, z, color)
      blink.push(.001 * lid)
      smile.push(.001 * grin)
      follow.push(.001 * look)
    }
    for (const side of [-1, 1]) {
      strip([0, 1], 6, (row, u) => {
        const y = 20 + 6 * sin(PI * u) - 4 * u + (row ? 1 : -1) * (2.5 - 1.8 * u)
        paint(y, side * (14 + 42 * u), 3, 0x5b302c, 0, 3)
      }, false)
      strip([-1, 1], 9, (row, u) => {
        const dy = (row === -1 ? -9 : 10) * sin(PI * u)
        paint(-5 + 4 * u + dy, side * (16 + 36 * u), 2.5, 0xfff2e1, -dy)
      }, false)
      for (const [radius, offset, color, dz, dy] of [
        [8.8, 4, 0x482527, 0, 0], [5.2, 5.2, 0x241922, 0, 1], [2.5, 6, 0xfff5d9, 3 * side, 3],
      ]) {
        strip([0, radius], 9, (r, u, c, s) => {
          paint(-2 + dy + c * r, side * (34 + dz + r * s), offset, color, -c * r - dy, 0, 3)
        })
      }
      strip([0, 1], 9, (row, u) => {
        const arc = sin(PI * u)
        paint(-5 + 6 * u + 10 * arc + row * (arc * 3 + 1.5), side * (16 + 39 * u),
          6, 0x371e24, -8 * arc)
      }, false)
    }
    for (const [v, color] of [[1, 0xab434c], [-1, 0xe56b66]]) {
      strip([0, 1], 9, (row, u) => {
        const w = sin(PI * u)
        paint(-62 + 4 * (1 - w) + row * w * v * 5.2, (u - .5) * 47, 3, color, 0, 9 * (1 - w))
      }, false)
    }
    // The hairline travels with the head. Anchor the ends to the spine,
    // bending only a few rows on each turn instead of skinning a second rig.
    strip([
      [121, 0, 0, 84, 0, 1], [111, 59, 60, 87, 0, 1.26], [74, 98, 91, 89, 0, 1.43],
      [56, 103, 94, 89, .6, 1.16], [16, 110, 99, 90, .86, .85],
      [-38, 108, 102, 95, 1.04, 1.18], [-84, 104, 104, 100, 1.26, .91],
      [-130, 95, 113, 116, 1.69, .82], [-177, 81, 125, 129, 1.89, .83],
      [-249, 81, 141, 147, 2.0, 1.19], [-328, 70, 147, 144, 2.01, .94],
      [-391, 64, 151, 141, 2.2, 1.17],
    ], 21, ([y, d, w, x, opening, shade], u) => {
      const a = lerp(opening, 2 * PI - opening, u)
      const wave = cos(24 * PI * u) * .13 + cos(9 * PI * u) * .18
      point(x - d * cos(a), y + (y < -370 ? 48 * cos(a) + wave * 61 : 0),
        w * sin(a), 0x49302d, shade * (1 + wave + .16 * sin(a)))
      lock.push(smoothstep(-y, 54, 183))
    }, false)
  })
  const pos = mesh.geometry.attributes.position.setUsage(T.DynamicDrawUsage)
  const base = pos.array.slice()
  return (lid, look, grin, sway) => {
    for (let i = 0; i < blink.length; i++) {
      pos.setY(i, base[3 * i + 1] + blink[i] * lid + smile[i] * grin)
      pos.setZ(i, base[3 * i + 2] + follow[i] * look * (1 - lid))
    }
    inverse.copy(face.parent.quaternion).invert()
    for (let k = 0; k < lock.length; k++) {
      if (!lock[k]) continue
      const i = blink.length + k, j = i * 3
      direction.fromArray(base, j).add(face.position)
      direction.z += direction.y * sway
      direction.applyQuaternion(inverse).sub(face.position)
      pos.setXYZ(i, lerp(base[j], direction.x, lock[k]), lerp(base[j + 1], direction.y, lock[k]),
        lerp(base[j + 2], direction.z, lock[k]))
    }
    pos.needsUpdate = true
  }
}

function joint(parent, x, y, z) {
  const pivot = new T.Group()
  pivot.position.set(x, y, z)
  parent.add(pivot)
  return pivot
}

function rig(scene) {
  const material = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const root = joint(scene, islandSeat.x, islandSeat.y, islandSeat.z)
  root.name = 'Companion'
  root.rotation.y = islandSeat.yaw
  batch(root, material, 'Companion seated', seated)
  const spine = joint(root, 0, 0, 0)
  spine.scale.setScalar(scale)
  batch(spine, material, 'Companion blouse', blouse)
  const neck = joint(spine, 0, .531, 0)
  const face = joint(neck, -.076, .086, 0)
  face.name = 'passenger-face'
  batch(face, material, 'Companion portrait', portrait)
  const animateFace = expression(face, material)
  function arm(side) {
    const shoulder = joint(spine, -.006, .426, .142 * side)
    const elbow = joint(shoulder, 0, -.286, 0)
    const wrist = joint(elbow, 0, -.25, 0)
    batch(shoulder, material, 'Companion upper arm', upperArm)
    batch(elbow, material, 'Companion forearm', forearm)
    return { shoulder, elbow, wrist, curl: makeHand(wrist, material, side) }
  }
  return { root, spine, neck, animateFace, left: arm(1), right: arm(-1) }
}

// Two-bone solver. The end joint has an independent orientation for the
// foot or the hand. All targets and bend directions are in parent space.
function solver() {
  const down = vec(0, -1, 0)
  const direction = vec(),
    joint = vec(),
    distal = vec()
  const a = new T.Quaternion(),
    b = new T.Quaternion()
  return function solve(first, second, third, target, pole, end) {
    const l1 = -second.position.y,
      l2 = -third.position.y
    direction.subVectors(target, first.position)
    const length = clamp(direction.length(), Math.abs(l1 - l2) + 0.0001, l1 + l2 - 0.00001)
    direction.normalize()
    const along = (length * length + l1 * l1 - l2 * l2) / (2 * length)
    joint
      .copy(pole)
      .addScaledVector(direction, -direction.dot(pole))
      .normalize()
      .multiplyScalar(Math.sqrt(Math.max(0, l1 * l1 - along * along)))
      .addScaledVector(direction, along)
    distal.copy(direction).multiplyScalar(length).sub(joint).normalize()
    a.setFromUnitVectors(down, joint.normalize())
    b.setFromUnitVectors(down, distal)
    first.quaternion.copy(a)
    second.quaternion.copy(a.invert()).multiply(b)
    third.quaternion.copy(b.invert()).multiply(end)
  }
}

// The rig faces local -X. Turning the stool through a quarter turn puts
// forward along world +Z and places the hands on opposite sides of the keys.
export function createCompanion(scene) {
  const { root, spine, neck, animateFace, left, right } = rig(scene)
  const solve = solver()
  const target = vec()
  const pole = vec()
  const hand = new T.Quaternion()
  const inverse = new T.Quaternion()
  const home = vec(islandSeat.z - laptop.z, laptop.y - islandSeat.y, laptop.x - islandSeat.x)
  const screen = home.clone().add(vec(-0.15, 0.191, 0))
  const tabby = vec(
    islandSeat.z - islandCat.z + 0.09,
    islandCat.y - islandSeat.y + 0.246,
    islandCat.x - islandSeat.x - 0.06,
  )

  // Stagger the hands and release each key before pressing the next.
  // Keeping all typing targets in the stool frame lets the torso breathe
  // and shift without moving the hands through the top of the keyboard.
  const fingers = [0, 1, 0, 2, 1, 0, 3, 1, 2, 0, 1]
  const handAngle = new T.Euler(0, 0, -PI / 2, 'YZX')
  function type(limb, side, time, beat, active) {
    const step = Math.floor(beat)
    const phase = beat - step
    // A quick downstroke, brief contact, and slower release. Neighboring
    // fingers curl a little without ever touching the keyboard.
    const press = active * (smoothstep(phase, .22, .47) - smoothstep(phase, .53, .91))
    const finger = fingers[step % fingers.length]
    limb.curl(finger, press, time)
    const sweep = sin(3.1 * time + 2 * side)
    const settle = 1 - press
    const relax = 1 - active
    target.set(
      home.x + .093 + side * .004 + .01 * active * sin(4.9 * time + side) + .008 * relax,
      // Key face + 36.8 mm of fingertip reach in local units.
      home.y + .020 + scale * .0368 + settle * (.003 + side * .001 + .0014 * sweep - .006 * relax),
      home.z + side * (.077 + active * .014 * sweep + .004 * relax) + .004,
    )
    target.applyQuaternion(inverse).multiplyScalar(1 / scale)
    pole.set(0, -1, side * (.215 + .035 * relax) + .045).applyQuaternion(inverse)
    handAngle.y = -side * (.106 + .024 * sweep + .055 * relax)
    handAngle.z = -PI / 2 + settle * (.015 * sweep + .015 * relax)
    hand.setFromEuler(handAngle).premultiply(inverse)
    solve(limb.shoulder, limb.elbow, limb.wrist, target, pole, hand)
  }

  function lid(time, at) {
    const t = time - at
    return smoothstep(t, -.064, 0) - smoothstep(t, .032, .145)
  }

  let reactionTime = -Infinity, lastTime = 0, heart
  const visitor = vec()
  function update(time) {
    lastTime = time
    const age = time-reactionTime
    const greeting = age < 1.85 ? smoothstep(age,0,.23)*(1-smoothstep(age,1.2,1.85)) : 0
    const glance = islandGlance(time)
    const pause = typingPause(time)
    const typing = typingActivity(time, pause)*(1-greeting)
    // Reuse the original two idle oscillators: a relaxed breath and a slower
    // seated weight transfer. The shirt and hair already follow these joints.
    const breath = sin(time * 1.43 + .24 * sin(.61 * time))
    const shift = sin(time * .72)
    spine.rotation.set(
      -.021 + shift * .016 + .025 * pause,
      .025 + .055 * glance + .008 * sin(.8 * time),
      .165 + .012 * breath - .034 * pause,
      'YXZ',
    )
    inverse.copy(spine.quaternion).invert()

    // Solve the gaze in spine space, allowing for the height of the eyes
    // above the neck joint. Glance at the cat between bursts of typing.
    target.copy(screen).lerp(tabby, glance).applyQuaternion(inverse).addScaledVector(neck.position, -scale)
    let yaw = Math.atan2(target.z, -target.x)
    let pitch =
      Math.atan2(-target.y, Math.hypot(target.x, target.z)) + Math.asin((0.086 * scale) / target.length())
    if (greeting) {
      target.copy(visitor).applyQuaternion(inverse).addScaledVector(neck.position,-scale)
      const greetYaw = clamp(Math.atan2(target.z,-target.x),-1.28,1.28)
      yaw = lerp(yaw,greetYaw,greeting)
      pitch = lerp(pitch,clamp(Math.atan2(-target.y,Math.hypot(target.x,target.z)),-.34,.25)+.10*sin(age*5),greeting)
    }
    neck.rotation.set(
      0.022 * shift + 0.07 * glance + .055*greeting,
      yaw + 0.015 * sin(time * 1.24),
      pitch + 0.009 * breath,
      'YZX',
    )
    // Rest the eyes between bursts and briefly close them on the turn.
    const t = time % 13.8
    const blink = lid(t, 2.13) + lid(t, 5.39) + lid(t, 7.67) + lid(t, 11.58) + .72 * lid(t, 11.91)
    // Lead the turn slightly with the eyes, then settle as the head catches up.
    const lead = islandGlance(time + 0.16) - glance
    animateFace(Math.max(blink, .32 * greeting),
      (.12 * sin(time * 2.7) * (1 - glance) + .9 * lead) * (1 - greeting),
      clamp(.13 + .27 * glance + .035 * shift + .62 * greeting, 0, 1), .028 * shift + .013 * breath - .065 * lead)
    const beat = 2.46 * time + 0.18 * sin(3.52 * time) + 0.1 * sin(1.32 * time)
    type(left, 1, time, beat, typing)
    type(right, -1, time, beat + 3.5 + .14 * sin(2.8 * time), typing)
    if (heart) {
      heart.visible = greeting > .001
      if (heart.visible) {
        heart.position.set(-.11,.78+Math.min(.14,age*.075),-.025)
        heart.rotation.y = Math.atan2(visitor.x-heart.position.x,visitor.z-heart.position.z)
        heart.scale.setScalar(greeting*(1+.08*sin(age*11)))
      }
    }
  }
  update.react = eye => {
    if (!heart) { heart=makeCompanionHeart(); root.add(heart) }
    root.updateWorldMatrix(true,false)
    visitor.copy(eye); root.worldToLocal(visitor)
    reactionTime=lastTime
  }
  update.reacting = () => lastTime-reactionTime < 1.85
  update(0)
  return update
}

// Build the single pose only on first sight. Offscreen time is sampled
// on return, so Snowball and the keyboard stay synchronized.
export function kitchenCompanion(scene) {
  const anchor = new T.Group()
  anchor.name = 'Companion'
  scene.add(anchor)
  const pick = companionPicker()
  let animate, lastPose = -Infinity
  function prepare() {
    if (animate) return
    animate = createCompanion(anchor)
    anchor.children[0].name = 'Seated typist'
  }
  function tick(time, dt, reflection, eye) {
    if (!anchor.visible && !reflection) {
      lastPose = -Infinity
      return false
    }
    prepare()
    if (eye && !animate.reacting() && (eye.x - islandSeat.x) ** 2 + (eye.z - islandSeat.z) ** 2 > 16 &&
        Math.floor(time * 12) === Math.floor(lastPose * 12)) return true
    lastPose = time
    animate(time)
    return true
  }
  tick.pick = ray => anchor.visible ? pick(ray) : Infinity
  tick.react = eye => {
    if (!anchor.visible) return
    prepare()
    animate.react(eye)
  }
  tick.prepare = prepare
  return tick
}
