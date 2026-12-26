import { roundedRect } from './canvasCompat.js'

export function workspace(c, w, h) {
  const ink = '#58152c',
    berry = '#a40940',
    rose = '#f46991',
    blush = '#ffbed1',
    ivory = '#ffeedc'
  const rect = (x, y, width, height, color) => {
    c.fillStyle = color
    c.fillRect(x, y, width, height)
  }
  function text(value, x, y, font = '13px sans-serif', color = '#eceaf2') {
    c.fillStyle = color
    c.font = font
    c.fillText(value, x, y)
  }
  function wordmark(x, y, width, size, color) {
    c.save()
    c.font = 'italic bold ' + size + 'px Georgia, serif'
    c.fillStyle = color
    c.textAlign = 'center'
    c.fillText('Muse', x, y, width)
    c.restore()
  }
  function shape(path, color) {
    c.fillStyle = color
    c.fill(new Path2D(path))
  }
  function sheen(x, width, ...colors) {
    const g = c.createLinearGradient(x, 0, x + width, 0)
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
    return g
  }
  function oval(x, y, rx, ry, color, angle = 0) {
    c.beginPath()
    c.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI)
    c.fillStyle = color
    c.fill()
  }

  // Dark vector editor, including the selected layer and the print palette.
  rect(0, 0, w, h, '#27262e')
  rect(0, 38, 680, 462, '#4b4b57')
  ;['#ff625b', '#ffbd44', '#34cc56'].forEach((color, i) => oval(20 + i * 21, 19, 6, 6, color))
  text('Muse   /   Satin Lipstick   /   Carton.ai', 106, 24, 'bold 16px sans-serif')
  text('CMYK    125%', 685, 24)
  text('01   PRODUCT PROOF', 16, 62)
  text('02   CARTON DIELINE', 383, 62)
  text('Swatches', 694, 73, 'bold 16px sans-serif')
  ;[ink, berry, rose, blush, '#d39b65', ivory].forEach((color, i) =>
    rect(694 + (i % 3) * 31, 89 + 31 * Math.floor(i / 3), 28, 28, color),
  )
  text('Layers', 694, 189, 'bold 16px sans-serif')
  ;['Cut', 'Crease', 'Wordmark', 'Petals', 'Base'].forEach((name, i) => {
    const y = 204 + i * 34
    rect(681, y, 119, 32, i === 2 ? '#345890' : '#34343f')
    oval(698, y + 16, 7, 4, '#e4e2ec')
    oval(698, y + 16, 3, 3, '#353343')
    text(name, 713, y + 21)
  })
  rect(700, 402, 42, 42, blush)
  rect(719, 422, 42, 42, berry)
  rect(726, 429, 28, 28, ivory)

  // 100 x 300 front artwork, reused at two different scales.
  function face(x, y, scale) {
    c.save()
    c.translate(x, y)
    c.scale(scale, scale)
    rect(0, 0, 100, 300, berry)
    c.beginPath()
    c.rect(0, 0, 100, 300)
    c.clip()
    for (let i = 0; i < 9; i++) {
      const a = (i * Math.PI * 2) / 9
      oval(27 + 41 * Math.cos(a), 168 + 41 * Math.sin(a), 47, 14, i % 2 ? rose : blush, a)
    }
    oval(27, 168, 12, 12, ivory)
    wordmark(50, 46, 84, 37, ivory)
    text('S A T I N   L I P', 10, 68, 'bold 11px sans-serif', ivory)
    text('04   ROSE', 14, 275, 'bold 14px sans-serif', ivory)
    text('3.5 g  /  0.12 oz', 13, 291, '10px sans-serif', ivory)
    c.restore()
  }

  const studio = c.createLinearGradient(38, 96, 323, 452)
  studio.addColorStop(0, '#ffeddf')
  studio.addColorStop(1, '#f7a2b8')
  rect(15, 74, 355, 410, studio)
  oval(210, 442, 147, 16, '#98254540')
  shape('M 219 132 L 246 119 H 346 L 319 132 Z', blush)
  shape('M 319 132 L 346 119 V 419 L 319 432 Z', ink)
  face(219, 132, 1)
  rect(318, 132, 2, 300, '#ffdfab')
  // Angled wax tip, reflective gold collar and black cherry lacquer case.
  const gold = (x, width) => sheen(x, width, '#8a3c20', '#f2b773', '#ffffd6', '#e79748', '#9c5135', '#ffdd8d')
  const wax = sheen(86, 83, '#98012e', '#ed1747', '#ff5274', '#dc083b', '#88042e')
  shape('M86 169 Q86 147 144 105 Q169 91 169 126 V232 H86 Z', wax)
  oval(127, 136, 48, 17, '#ff5679', -0.67)
  oval(119, 135, 33, 5, '#ff99a0', -0.67)
  oval(127, 220, 50, 9, ink)
  rect(77, 220, 100, 81, gold(77, 100))
  oval(127, 291, 60, 10, '#431128')
  rect(67, 291, 120, 141, sheen(67, 120, '#1e1121', '#6a2139', '#380e24', '#190b19', '#5c1731'))
  oval(127, 432, 60, 10, '#280e21')
  rect(67, 296, 120, 11, gold(67, 120))
  rect(75, 312, 3, 111, '#ffced052')
  wordmark(127, 386, 99, 41, '#ffdf9e')

  // Cut contour, tuck flaps, folds, back-panel copy and a barcode.
  rect(382, 74, 284, 410, '#fff9f4')
  shape('M404 186 L390 196 V356 L404 366 Z', blush)
  for (let i = 0; i < 4; i++) {
    const x = 404 + i * 60
    rect(x, 186, 60, 180, i % 2 ? ink : berry)
    if (i % 2) {
      rect(x + 1, 147, 58, 39, blush)
      rect(x + 1, 366, 58, 39, blush)
    }
  }
  rect(525, 126, 58, 60, rose)
  rect(528, 110, 52, 16, blush)
  rect(405, 366, 58, 60, rose)
  rect(408, 426, 52, 16, blush)
  text('04', 540, 162, 'bold 24px sans-serif', ink)
  for (let i = 0; i < 18; i++) rect(410, 198 + i * 6, i % 6 === 5 ? 28 : 47, 2, blush)
  rect(410, 322, 48, 32, ivory)
  for (let i = 0; i < 15; i++) rect(412 + 3 * i, 325, i % 3 === 1 ? 2 : 1, 26, ink)
  face(524, 186, 0.6)
  c.strokeStyle = '#18c6e0'
  c.lineWidth = 1.5
  c.setLineDash([5, 3])
  c.strokeRect(404, 186, 240, 180)
  for (let i = 1; i < 4; i++) {
    c.beginPath()
    c.moveTo(404 + i * 60, 186)
    c.lineTo(404 + i * 60, 366)
    c.stroke()
  }
  c.setLineDash([])
  c.strokeStyle = '#2c96ff'
  c.lineWidth = 2
  c.strokeRect(523, 191, 62, 29)
  for (const x of [523, 585]) for (const y of [191, 220]) rect(x - 3, y - 3, 6, 6, '#33acff')
  shape('M581 214 L590 247 L595 235 L610 233 Z', 'white')
  shape('M584 218 L591 241 L595 232 L604 232 Z', '#16121b')
}
