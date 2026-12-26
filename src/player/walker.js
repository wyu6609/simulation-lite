import * as T from 'three'
import {batch} from '../batch.js'
const fleece=0xbcc2c5,trim=0x989c9b
export const ankleHeight = 0.083
const sock = 0x17181c
const denim = 0x2a303c,
  seam = 0x20252f,
  skin = 0xd99e7e
const { cos, sin, PI } = Math
const round = (v, p) => Math.sign(v) * Math.abs(v) ** p

// One vertex-coloured mesh per rigid segment. Section dimensions here
// are millimetres; the joint positions and world transforms are metres.
function tailor(material, draw) {
  const points = [],
    colors = [],
    indices = []
  const pigment = new T.Color()
  function patch(color, n, m, sample, wrap = false) {
    const offset = points.length / 3,
      cols = wrap ? n : n + 1
    pigment.setHex(color)
    for (let j = 0; j <= m; j++) {
      for (let i = 0; i < cols; i++) {
        const [x, y, z, tone = 1] = sample(i / n, j / m)
        points.push(x * 0.001, y * 0.001, z * 0.001)
        colors.push(pigment.r * tone, pigment.g * tone, pigment.b * tone)
        if (i === n || j === m) continue
        const a = offset + j * cols + i,
          b = offset + j * cols + ((i + 1) % cols)
        indices.push(a, b, a + cols, b, b + cols, a + cols)
      }
    }
  }
  // Each row gives height, half depth, half width, fore/aft and lateral
  // offsets, and an optional shadow value for folds and seams.
  function loft(color, rows, p = 0.93, n = 7) {
    patch(
      color,
      n,
      rows.length - 1,
      (u, v) => {
        const [y, d, w, x = 0, z = 0, shade = 1] = rows[Math.round(v * (rows.length - 1))]
        return [x - d * round(cos(2 * PI * u), p), y, z + w * round(sin(2 * PI * u), p), shade]
      },
      true,
    )
  }
  draw(loft)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return new T.Mesh(g, material)
}

function neckline(loft) {
  loft(
    skin,
    [
      [553, 66, 64, 0, 0, 0.6],
      [601, 64, 62, 0, 0, 0.67],
      [653, 61, 57, 0, 0, 0.52],
      [708, 48, 47, 0, 0, 0.53],
    ],
    1,
    7,
  )
}

function hand(loft) {
  // Palm faces local +X. Mirror the thumb toward the midline for each hand.
  loft(
    skin,
    [
      [12, 19, 22],
      [0, 20, 26],
      [-25, 18, 35],
      [-48, 19, 41],
      [-74, 15, 42],
      [-89, 12, 37],
      [-99, 2, 24],
    ],
    0.8,
  )
  for (const [base, splay, len, r] of [
    [-29, -12, 79, 10],
    [-9, -3, 88, 10],
    [11, 6, 82, 9.5],
    [30, 15, 64, 8],
  ]) {
    loft(
      skin,
      [
        [-75, r, r, 0, base],
        [-92, r, r, 0, base],
        [-89 - len * 0.45, r * 0.89, r * 0.9, 1, base + 0.45 * splay, 0.93],
        [-89 - len * 0.71, r * 0.85, r * 0.85, 4, base + 0.71 * splay],
        [-89 - len + 7, r * 0.82, r * 0.84, 6, base + splay],
        [-89 - len + 2, r * 0.55, r * 0.56, 7, base + splay],
        [-89 - len, 0, 0, 8, base + splay],
      ],
      1,
      5,
    )
  }
  loft(
    skin,
    [
      [-19, 0, 0, 3, -16],
      [-33, 15, 17, 6, -27],
      [-48, 14, 16, 10, -41],
      [-65, 12, 14, 13, -56],
      [-80, 11, 12, 17, -62],
      [-88, 9, 9, 18, -64],
      [-92, 6, 6, 19, -64],
      [-94, 0, 0, 19, -64],
    ],
    1,
    6,
  )
}

function joint(parent, x, y, z) {
  const part = new T.Group()
  part.position.set(x, y, z)
  parent.add(part)
  return part
}

export function makeWalker(reflection = true) {
  const root = new T.Group()
  root.name = 'Player'
  const material = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    vertexColors: true,
  })
  const spine = joint(root, 0, 0, 0)
  const cloth = material
  const torso=tailor(cloth, loft=>loft(fleece,[[620,62,86],[534,116,221],[368,148,202],[145,137,176],[15,148,171],[-42,113,135]],.78,9))
  torso.name = "Driver full-zip fleece"
  spine.add(torso)
  let look=()=>{}
  if(reflection){
    const neck = tailor(material, neckline)
    neck.name = 'Player neckline'
    neck.layers.set(1)
    spine.add(neck)
    const head = joint(spine, 0, 0.65, 0)
    head.name = 'Player head'
    head.layers.set(1)
    const skull=batch(head,'Reflection')
    skull.ball(0xe8aa86,-.042,.085,0,.116,.153,.11)
    skull.ball(0x282330,-.021,.17,0,.127,.098,.117)
    skull.ball(0xd89278,-.155,.07,0,.02,.022,.017)
    skull.box(0x663c39,-.144,.034,0,.013,.009,.054)
    skull.finish().layers.set(1)
    const eyes=batch(head,'Eyes')
    for(const side of [-1,1]) eyes.ball(0x322435,-.146,0,side*.04,.012,.009,.01)
    const lids=eyes.finish()
    lids.layers.set(1)
    lids.position.y=.094
    look = function(pitch, time) {
      // Counter the walker's shoulder swing to keep the gaze level.
      head.rotation.set(
        -spine.rotation.x,
        -spine.rotation.y,
        -spine.rotation.z - T.MathUtils.clamp(pitch * 0.75, -0.65, 0.52),
      )
      const phase = (time + 0.52 * sin(0.83 * time)) % 4.1
      lids.scale.y = .1 + .9 * T.MathUtils.smoothstep(Math.abs(phase - 2.2), .012, .114)
    }
  }
  root.add(
    tailor(material, (loft) =>
      loft(
        denim,
        [
          [-114, 0, 0, 9],
          [-95, 77, 113, 7],
          [-61, 100, 155, 6],
          [-20, 108, 161],
          [27, 104, 153],
          [44, 0, 0],
        ],
        0.85,
        8,
      ),
    ),
  )

  // Rounded ends overlap the next sleeve or trouser section so the
  // silhouette stays continuous at full knee and elbow flexion.
  const upper = tailor(cloth, (loft) =>
    loft(fleece, [
      [65, 0, 0],
      [56, 40, 31],
      [31, 72, 55],
      [-10, 83, 68],
      [-54, 81, 68],
      [-109, 74, 60],
      [-220, 63, 57],
      [-256, 68, 59],
      [-266, 62, 56, 0, 0, 0.75],
      [-283, 66, 59],
      [-314, 60, 55],
      [-345, 49, 43],
      [-369, 0, 0],
    ]),
  )
  const lower = tailor(cloth, (loft) => {
    loft(fleece, [
      [54, 0, 0],
      [34, 48, 42],
      [0, 58, 53],
      [-34, 61, 56],
      [-82, 60, 55],
      [-151, 50, 48],
      [-184, 52, 48],
      [-195, 44, 42, 0, 0, 0.65],
      [-212, 50, 47],
      [-224, 43, 41],
      [-234, 44, 42],
      [-252, 40, 37],
      [-264, 35, 33],
      [-266, 19, 22],
    ])
    loft(trim, [
      [-253, 41, 38],
      [-261, 40, 37],
      [-265, 38, 36],
      [-266, 19, 22],
    ])
  })
  const palm = tailor(material, hand)
  // Curl the fingers at rest and around the mouse. The same palm and
  // phalanges articulate in both poses, including the thumb.
  const pos = palm.geometry.attributes.position
  const curl = pos.clone()
  const grip = pos.clone()
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    const reach = Math.max(0, -y - 0.082)
    const bend = Math.min(1, reach / 0.073)
    const thumb = i >= pos.count - 8 * 6 // Last eight rings of the palm mesh.
    curl.setXYZ(i, x + (thumb ? 0.014 : 0.047) * bend * bend, y + 0.036 * bend * bend, z * (1 - 0.18 * bend))
    // Bring index and middle fingers around the wheel and let the thumb
    // and outer fingers drop down the curved sides of the mouse.
    const side = T.MathUtils.smoothstep(z, 0, 0.04)
    const wrap = T.MathUtils.smoothstep(-y, 0.035, 0.09)
    grip.setXYZ(
      i,
      x + (thumb ? 0.025 * wrap : (0.022 + side * 0.02) * bend * bend),
      y + 0.019 * bend * bend,
      z + (thumb ? 0.01 * wrap : (0.012 - side * 0.02 - z * 0.09) * bend),
    )
  }
  palm.geometry.morphAttributes.position = [curl, grip]
  palm.updateMorphTargets()
  const thigh = tailor(material, (loft) =>
    loft(
      denim,
      [
        [68, 0, 0],
        [38, 64, 50],
        [0, 84, 65],
        [-38, 92, 77],
        [-79, 102, 84],
        [-145, 94, 83],
        [-247, 85, 76],
        [-335, 73, 68],
        [-378, 78, 68],
        [-392, 72, 64, 0, 0, 0.74],
        [-409, 76, 66],
        [-427, 70, 64],
        [-467, 55, 50],
        [-491, 0, 0],
      ],
      0.88,
    ),
  )
  const calf = tailor(material, (loft) => {
    loft(denim, [
      [60, 0, 0],
      [36, 54, 51],
      [0, 68, 62],
      [-46, 66, 62],
      [-114, 71, 65, 7],
      [-168, 69, 62, 9],
      [-264, 56, 53, 4],
      [-302, 55, 53],
      [-321, 59, 55],
      [-332, 54, 53, 0, 0, 0.7],
      [-347, 60, 54],
      [-362, 51, 50],
      [-385, 48, 47],
    ])
    loft(seam, [
      [-359, 53, 51],
      [-376, 52, 49],
      [-387, 48, 47],
      [-389, 36, 36],
    ])
    loft(sock, [
      [-374, 41, 39],
      [-433, 41, 38],
    ])
  })
  const foot = tailor(material, (loft) => {
    // A charcoal-black knit, with a snug heel, a broad toe box and a
    // shallow reinforced seam. The local origin is the floor contact.
    loft(sock, [
      [121, 39, 37], [105, 43, 39], [100, 42, 38, 0, 0, 0.7],
      [93, 44, 39], [81, 48, 39, -5], [68, 63, 40, -19],
      [55, 94, 46, -49], [46, 122, 50, -75, 2], [43, 125, 51, -78, 2, 0.65],
      [40, 130, 51, -83, 2, 1.15], [31, 133, 52, -87, 2, 1.15],
      [21, 133, 51, -88, 2], [9, 126, 48, -84, 1],
      [2, 109, 42, -74, 0, 0.72], [0, 101, 37, -73], [0, 0, 0, -73],
    ], 0.78)
  })
  foot.name = 'sock'
  foot.position.y = -ankleHeight
  upper.name = 'upper sleeve'
  lower.name = 'cuff'
  thigh.name = 'thigh'
  calf.name = 'calf'
  palm.name = 'hand'
  const side = (s) => {
    const shoulder = joint(spine, 0, 0.504, 0.194 * s)
    const elbow = joint(shoulder, 0, -0.315, 0)
    const wrist = joint(elbow, 0, -0.265, 0)
    const hip = joint(root, 0, 0, 0.091 * s)
    const knee = joint(hip, 0, -0.425, 0)
    const ankle = joint(knee, 0, -0.412, 0)
    for (const [pivot, mesh] of [
      [shoulder, upper],
      [elbow, lower],
      [wrist, palm],
      [hip, thigh],
      [knee, calf],
      [ankle, foot],
    ]) {
      const copy = mesh.clone()
      copy.scale.z = s
      copy.name = (s > 0 ? 'Left ' : 'Right ') + mesh.name
      pivot.add(copy)
    }
    return {
      shoulder,
      elbow,
      wrist,
      hip,
      knee,
      ankle,
      foot: ankle.children[0],
      hand: wrist.children[0],
      upper: shoulder.children[1],
      lower: elbow.children[1],
    }
  }
  const left = side(1), right = side(-1)
  return { root, spine, look, left, right }
}
