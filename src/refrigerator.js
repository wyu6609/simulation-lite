import * as THREE from 'three'
import { batch, group } from './batch.js'
import { movePlayer } from './navigation.js'

export const fridge = { x: -2.824, z: 6.816, width: 1.042, bottom: .66, top: 2.06, reach: 2.2 }
const half = fridge.width / 2
const steel = 0xbec2ca, liner = 0xf4f2ed, charcoal = 0x414052, glass = 0x93b9bf
const paper = new THREE.PlaneGeometry().rotateY(Math.PI)
const dot = new THREE.CircleGeometry(1, 7).rotateY(Math.PI)

// The waterfront snapshots and paw magnets share the door geometry. Each
// miniature print is just a stack of colored shapes, with no bitmap.
function snapshot(b, x, y, angle, side) {
  const dusk = angle < 0
  const c = Math.cos(angle), s = Math.sin(angle)
  const rotation = [0, 0, angle]
  function mark(shape, color, dx, dy, z, w, h = w) {
    b.add(shape, color, x + c * dx - s * dy, y + s * dx + c * dy, z, w, h, 1, rotation)
  }
  b.box(0xfff2d7, x, y, -.061, .162, .197, .008, rotation)
  mark(paper, dusk ? 0x43517c : side < 0 ? 0xea9773 : 0x89abbc, 0, .012, -.067, .136, .136)
  mark(dot, dusk ? 0xfaf1ca : 0xffdc96, side * .031, .041, -.068, .013)
  for (let i = -4; i <= 4; i++) {
    const h = .018 + .032 * Math.abs(Math.sin(i * 1.93 + y * 5))
    mark(paper, dusk ? 0x272c4d : 0x424558, i * .015, -.019 + h / 2, -.069, .0145, h)
  }
  mark(paper, dusk ? 0x364266 : 0x527d95, 0, -.037, -.07, .136, .038)
  for (const dy of [-.028, -.037, -.044]) mark(paper, 0xf6c691, side * .031, dy, -.071, -.023 - dy, .002)
  b.cyl(side < 0 ? 0xc85635 : dusk ? 0x23625d : 0xc79053, x - s * .078, y + c * .078,
    -.077, .023, .02, 1, [Math.PI / 2, 0, 0])
  mark(dot, 0xffebc7, 0, .073, -.088, .0075)
  for (const i of [-1, 0, 1]) mark(dot, 0xffebc7, .009 * i, .086 - .004 * Math.abs(i), -.088, .0035)
}

function door(root, side) {
  const pivot = group(root, side < 0 ? 'Refrigerator left door' : 'Refrigerator right door', side * (half - .012))
  const b = batch(pivot, 'Refrigerator door panel')
  const center = -side * .255
  b.box(steel, center, 1.36, 0, .50, 1.399, .116)
  b.box(charcoal, -side * .445, 1.313, -.090, .026, .677, .052)
  for (const y of [1.03, 1.60]) b.box(0xd0d5d8, -side * .445, y, -.075, .029, .035, .058)
  const prints = side < 0 ? [[-3.161, 1.61, .135]] : [[-2.561, 1.235, -.184], [-2.663, 1.667, .069]]
  for (const [x, y, angle] of prints) snapshot(b, x - fridge.x - pivot.position.x, y, angle, side)
  b.finish()
  return pivot
}

function bins(pivot, side, material) {
  const b = batch(pivot, 'Stocked door bins')
  const center = -side * .255
  b.box(charcoal, center, 1.36, .065, .48, 1.37, .018)
  b.box(liner, center, 1.36, .079, .451, 1.33, .032)
  const levels = [.78, 1.065, 1.38, 1.715]
  const palette = [0xb83b2d, 0xe6ac42, 0x819857, 0x623349, 0xf1dcae, 0x478186]
  levels.forEach((y, row) => {
    b.box(liner, center, y, .157, .414, .022, .137)
    b.box(glass, center, y + .056, .224, .414, .034, .012)
    for (let i = 0; i < 3; i++) {
      const x = center + (i - 1) * .119
      const h = (row ? .095 : .162) + .022 * ((i + row) % 3)
      const color = palette[(i + row * 2 + (side < 0 ? 0 : 1)) % palette.length]
      if (!row) {
        b.cyl(color, x, y + .012 + h / 2, .155, .044, h, .7, 0, 6)
        b.cyl(0xf3d19e, x, y + .024 + h, .155, .019, .026, 1, 0, 6)
      } else {
        b.box(color, x, y + .012 + h / 2, .155, .091, h, .088)
        b.box(i === 1 ? 0x627041 : 0xe2c79e, x, y + .02 + h, .155, .095, .016, .092)
      }
    }
  })
  const mesh = b.finish()
  mesh.material = material
  return mesh
}

function interior(root, material) {
  const shelves = group(root, 'Refrigerator stocked shelves')
  const b = batch(shelves, 'Modeled groceries')
  const fruit = (color, x, y, z, r) => b.ball(color, x, y, z, r, r * .95, r)
  // Shelf edges and ribs suggest glass without transparent panels or a
  // second pass. The colored jars and bowls taper from six or eight sides.
  for (const y of [1.06, 1.36, 1.66]) {
    b.box(0xd3e4e5, 0, y, .32, .89, .012, .52)
    b.box(glass, 0, y, .06, .91, .021, .025)
  }
  b.box(liner, 0, .77, .33, .9, .025, .53)
  b.box(glass, 0, .817, .076, .88, .086, .017)
  b.box(0xe7e9e6, 0, .973, .065, .9, .024, .026)
  b.box(0x849c9c, 0, .952, .053, .28, .012, .015)
  b.box(0xfff7d4, 0, 1.974, .34, .43, .018, .21)
  for (const [x, y, bowl, fruitColor] of [
    [.29, 1.67, 0xd2c3a0, 0xff9d25], [.29, 1.37, 0xc18456, 0xe64737], [0, 1.07, 0xfff5e7, 0x92ba44],
  ]) {
    b.cyl(bowl, x, y + .04, .245, .08, .08, 1.58)
    for (let i = -1; i <= 1; i++) fruit(fruitColor, x + i * .069, y + .108, .2 + .071 * (1 - Math.abs(i)), .045)
    fruit(fruitColor, x, y + .154, .203, .044)
  }
  for (const [y, color] of [[1.67, 0xabc350], [1.07, 0x61365d]]) {
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4
      const r = i < 5 ? .069 : .03
      fruit(color, -.28 + Math.sin(a) * r, y + .04 + (i < 5 ? 0 : .062), .24 + Math.cos(a) * r, .043)
    }
  }
  // Cut melon, sealed leftovers, juice, deli box, produce drawer.
  b.cyl(0x53704b, .02, 1.714, .26, .083, .088, 1.33)
  b.cyl(0xe76751, .02, 1.765, .26, .098, .018)
  b.box(0x89adbd, .032, 1.416, .26, .19, .092, .22)
  b.box(liner, .032, 1.468, .26, .204, .016, .23)
  for (let i = 0; i < 3; i++) {
    const x = -.355 + .108 * i
    b.cyl([0xf3b32f, 0xe58632, 0xece1c5][i], x, 1.472, .24, .044, .206, .92, 0, 6)
    b.cyl(0xd3d9db, x, 1.583, .24, .045, .016, 1, 0, 6)
    b.box(liner, x, 1.47, .196, .048, .071, .003)
  }
  b.box(0x955342, .283, 1.134, .25, .232, .13, .22)
  b.box(0xe4d1a4, .283, 1.207, .25, .243, .019, .231)
  for (let i = 0; i < 6; i++) fruit([0xd44335, 0xeaa420, 0xb3c35c][i % 3], -.35 + i * .14, .85, .181, .07)
  b.finish().material = material
  return shelves
}

export function createRefrigerator(scene) {
  const root = group(scene, 'Refrigerator', fridge.x, 0, fridge.z)
  const cabinet = batch(root, 'Refrigerator shell and freezer'), { box } = cabinet
  // Hollow shell. Keep a real opening behind the moving doors.
  box(charcoal, 0, 1.035, 0.749, 1.042, 2.07, 0.055)
  box(liner, 0, 1.357, 0.705, 0.92, 1.40, 0.027)
  for (const side of [-1, 1]) {
    box(charcoal, side * 0.495, 1.035, 0.405, 0.052, 2.07, 0.75)
    box(liner, side * 0.455, 1.36, 0.393, 0.026, 1.40, 0.658)
  }
  box(charcoal, 0, 2.04, 0.406, 1.042, 0.06, 0.75)
  box(liner, 0, 1.995, 0.392, 0.92, 0.027, 0.655)
  box(charcoal, 0, 0.332, 0.406, 1.042, 0.664, 0.75)
  box(0x999ba9, 0, 0.35, -0.004, 1.038, 0.557, 0.116)
  box(charcoal, 0, 0.545, -0.086, 0.744, 0.023, 0.052)
  cabinet.finish()
  const doors = [-1, 1].map(side => door(root, side))

  // Allocate all inner batches together on first use. A single unlit
  // material modulates the baked colors as the door switch powers the lamp.
  const light = { value: 0 }
  let shelves, illuminated
  function stock() {
    if (shelves) return shelves
    illuminated = new THREE.MeshBasicMaterial({ vertexColors: true })
    shelves = interior(root, illuminated)
    shelves.visible = false
    for (const [i, pivot] of doors.entries()) bins(pivot, i * 2 - 1, illuminated).visible = false
    return shelves
  }
  // Door sweep follows the player's collision solver. When closed these
  // narrow bounds stay within the existing refrigerator footprint.
  const obstacles = doors.map(() => ({ x: fridge.x, z: fridge.z + 0.1, w: 0, d: 0 }))
  const caseBounds = new THREE.Box3(new THREE.Vector3(fridge.x - half, fridge.bottom, fridge.z - 0.12),
    new THREE.Vector3(fridge.x + half, fridge.top, fridge.z + 0.71))
  // Make the HUD forgiving at oblique angles and when aiming at the freezer.
  // Direct clicks still need to hit the actual appliance.
  const promptBounds = new THREE.Box3(new THREE.Vector3(fridge.x - half - 0.20, 0.12, fridge.z - 0.12),
    new THREE.Vector3(fridge.x + half + 0.20, fridge.top + 0.13, fridge.z + 0.30))
  caseBounds.min.y = 0.12
  const hitBoxes = [
    new THREE.Box3(new THREE.Vector3(0, fridge.bottom, -0.12), new THREE.Vector3(0.51, fridge.top, 0.23)),
    new THREE.Box3(new THREE.Vector3(-0.51, fridge.bottom, -0.12), new THREE.Vector3(0, fridge.top, 0.23)),
  ]
  const target = new THREE.Ray(), local = new THREE.Ray(), inverse = new THREE.Matrix4()
  const point = new THREE.Vector3()
  const openPrompt = { id: 'fridge', label: 'Open refrigerator' }
  const closePrompt = { id: 'fridge', label: 'Close refrigerator' }
  let open = false, progress = 0
  const distanceSq = player => (player.x - fridge.x) ** 2 + (player.z - fridge.z) ** 2
  // Require space for the French-door sweep before opening or manually closing.
  const clear = player => player.z < fridge.z - 0.69 || Math.abs(player.x - fridge.x) > half + 0.23
  function pose() {
    const angle = Math.PI * 0.5 * THREE.MathUtils.smoothstep(progress, 0, 1)
    const inside = progress > 0.001
    if (inside || shelves) stock().visible = inside
    const sin = Math.sin(angle), cos = Math.cos(angle)
    for (let i = 0; i < doors.length; i++) {
      const pivot = doors[i], obstacle = obstacles[i]
      if (shelves) pivot.children[1].visible = inside
      const side = i * 2 - 1
      pivot.rotation.y = -side * angle
      obstacle.x = fridge.x + pivot.position.x - side * (0.25 * cos + 0.065 * sin)
      obstacle.z = fridge.z - 0.25 * sin
      obstacle.w = cos * 0.50 + 0.12 + 0.13 * sin
      obstacle.d = sin * 0.50 + 0.12
    }
    light.value = 0.22 * THREE.MathUtils.smoothstep(progress, 0, 0.42)
    if (illuminated) illuminated.color.setScalar(.38 + light.value * 3.4)
    root.updateMatrixWorld(true)
  }
  pose()
  function nearby(player, ray) {
    if (player.z >= fridge.z - 0.15 || distanceSq(player) > fridge.reach ** 2) return null
    const direct = !!ray
    if (!ray) {
      target.origin.set(player.x, player.y, player.z)
      target.direction.set(-Math.sin(player.yaw) * Math.cos(player.pitch), Math.sin(player.pitch), -Math.cos(player.yaw) * Math.cos(player.pitch))
      ray = target
    }
    if (!ray.intersectsBox(direct ? caseBounds : promptBounds)) {
      if (!progress) return null
      let hit = false
      for (let i = 0; !hit && i < doors.length; i++) {
        inverse.copy(doors[i].matrixWorld).invert()
        local.copy(ray).applyMatrix4(inverse)
        hit = !!local.intersectBox(hitBoxes[i], point)
      }
      if (!hit) return null
    }
    return open ? closePrompt : openPrompt
  }
  function toggle(player) {
    if (distanceSq(player) > fridge.reach ** 2 || !clear(player)) return false
    open = !open
    return true
  }
  // An explicit interaction at close range takes a short collision-checked
  // step away from the door sweep. Never move the player through furniture.
  function activate(player, blockers) {
    if (distanceSq(player) > fridge.reach ** 2) return false
    if (!clear(player)) movePlayer(player, 0, fridge.z - 0.84 - player.z, blockers)
    return toggle(player)
  }
  function update(dt, player, instant = false) {
    if (open && distanceSq(player) > (fridge.reach + 0.18) ** 2) open = false
    if (progress === Number(open)) return
    // Do not swing a door into the viewer while they are peeking inside.
    if (!clear(player)) return
    const next = instant ? Number(open) : THREE.MathUtils.clamp(progress + (open ? 1 : -1) * dt / 0.55, 0, 1)
    if (next !== progress) { progress = next; pose() }
  }
  return { root, doors, prepare: stock, get shelves() { return stock() }, light, obstacles, nearby, toggle, activate, update, get open() { return open }, get progress() { return progress } }
}
