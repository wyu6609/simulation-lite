import * as THREE from 'three'
import { roundedRect, imageReady, fontReady } from './canvasCompat.js'
import { gradient } from './wallpaperArt.js'

export function texture(width, height, artist, pixel = false) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  artist(canvas.getContext('2d'), width, height)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  if (pixel) map.magFilter = THREE.NearestFilter
  map.anisotropy = 1
  return map
}


function star(ctx, x, y, s, color) {
  ctx.fillStyle = color
  ctx.fillRect(x - s, y, 2 * s + 1, 1)
  ctx.fillRect(x, y - s, 1, 2 * s + 1)
}

// Coalesce time changes while the screen is outside every camera. The
// first pass to see it gets the current minute.
export function bindDisplayClock(material, clock, paint) {
  let latest, dirty = false
  clock.onMinute(time => {
    latest = time
    dirty = true
  })
  material.onBeforeRender = () => {
    if (!dirty) return
    paint(latest)
    dirty = false
  }
  return { paintNow: material.onBeforeRender, invalidate() { dirty = true } }
}

function portrait(avatar, map) {
  function paint(ctx, w, h) {
    ctx.fillStyle = gradient(ctx, 0, h, ['#171f40', '#131932', '#1f2347'])
    ctx.fillRect(0, 0, w, h)
    const light = ctx.createRadialGradient(840, 200, 60, 840, 200, 470)
    light.addColorStop(0, '#445996')
    light.addColorStop(1, '#33246100')
    ctx.fillStyle = light
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#93a7ef15'
    for (let i = 0; i < w; i += 36) ctx.fillRect(i, 0, 1, h)
    for (let i = 0; i < h; i += 36) ctx.fillRect(0, i, w, 1)
    for (let i = 0; i < 26; i++) {
      const x = 545 + ((i * 207) % 515),
        y = (i * 181) % 450
      star(ctx, x, y, i % 5 === 1 ? 6 : 2, '#c1d8ffb3')
    }
    ctx.save()
    ctx.beginPath()
    ctx.arc(832, 224, 164, 0, Math.PI * 2)
    ctx.clip()
    ctx.fillStyle = gradient(ctx, 60, 330, ['#b7dfff', '#73a8fb', '#8b85ee'])
    ctx.fillRect(660, 55, 344, 340)
    ctx.imageSmoothingEnabled = false
    if (avatar) ctx.drawImage(avatar, 662, 54, 340, 340)
    else {
      ctx.font = '700 120px "IBM Plex Mono", monospace'
      ctx.fillStyle = '#191d42'
      ctx.fillText('WY', 760, 261)
    }
    ctx.restore()
    ctx.strokeStyle = '#bdecff'
    ctx.lineWidth = 5
    ctx.stroke()
    ctx.fillStyle = '#a7d9ff'
    ctx.font = '400 29px Silkscreen, monospace'
    ctx.fillText('> HELLO WORLD', 70, 106)
    ctx.fillStyle = '#fff8e7'
    ctx.font = '700 92px "IBM Plex Mono",monospace'
    ctx.letterSpacing = '-6px'
    ctx.fillText('William Yu', 65, 205)
    const end = ctx.measureText('William Yu').width + 76
    ctx.fillStyle = '#86cfff'
    ctx.fillRect(end, 190, 15, 15)
    ctx.letterSpacing = '0px'
    ctx.fillStyle = '#d4d9fa'
    ctx.font = '500 38px "IBM Plex Mono",monospace'
    ctx.fillText('Software Engineer', 72, 266)
    ctx.fillStyle = '#448aca'
    ctx.fillRect(72, 312, 342, 65)
    ctx.fillStyle = '#95dcff'
    ctx.fillRect(72, 306, 342, 65)
    ctx.fillStyle = '#141b3b'
    ctx.font = '700 31px "IBM Plex Mono",monospace'
    ctx.fillText('View portfolio', 93, 349)
    ctx.fillRect(368, 327, 23, 5)
    ctx.fillRect(386, 327, 5, 23)
    for (let i = 0; i < 5; i++) ctx.fillRect(381 - 4 * i, 332 + 4 * i, 6, 6)
  }
  const ctx=map.image.getContext('2d')
  ctx.save()
  ctx.scale(.6,.6)
  paint(ctx,1080,450)
  ctx.restore()
  map.needsUpdate = true
}

// A single baked image replaces the six-layer animated wallpaper shader.
// Only the desktop clock repaints the texture, once per visible minute.
export function bindPortraitWallpaper(clock, face, image) {
  const w = 360, h = 640
  const map = texture(w, h, () => {})
  face.map = map
  face.needsUpdate = true
  const ctx = map.image.getContext('2d')
  function paintClock(time) {
    if (image.naturalWidth) ctx.drawImage(image, 0, 0, w, h)
    else {
      // Retain a legible static screen if the image is still loading or fails.
      ctx.fillStyle = gradient(ctx, 0, h, ['#00233b', '#077e96', '#93e3e4'])
      ctx.fillRect(0, 0, w, h)
    }
    ctx.save()
    ctx.translate(0, h - 17)
    ctx.fillStyle = '#111a2be8'
    ctx.fillRect(0, 0, w, 17)
    const icons = [
      '#36bdf7',
      '#c4d6ff',
      '#ffc253',
      '#2adac5',
      '#b68fff',
      '#ec6567',
      '#70b3ff',
      '#84c56e',
      '#ff8132',
    ]
    icons.forEach((color, i) => {
      ctx.fillStyle = color
      ctx.beginPath()
      roundedRect(ctx,120 + i * 14, 4, 8, 8, i % 2 ? 4 : 1.5)
      ctx.fill()
      ctx.fillStyle = '#fff9'
      ctx.fillRect(122 + i * 14, 6, 4, 2)
    })
    ctx.fillStyle = '#ffffff'
    ctx.font = '700 6px "IBM Plex Mono", monospace'
    ctx.textAlign = 'right'
    ctx.fillText(time, w - 3, 11)
    for (let i = 0; i < 4; i++) ctx.fillRect(w - 51 + i * 2, 11 - i, 1, i + 1)
    ctx.fillRect(w - 40, 7, 6, 4)
    ctx.restore()
    map.needsUpdate = true
  }
  const displayClock = bindDisplayClock(face, clock, paintClock)
  displayClock.paintNow()
  return displayClock.invalidate
}

export async function displays(clock) {
  const avatar = new Image()
  avatar.src = import.meta.env.BASE_URL + 'avatar.webp'
  const ready = Promise.allSettled([
    imageReady(avatar),
    fontReady('700 40px "IBM Plex Mono"',document.fonts),
    fontReady('500 24px "IBM Plex Mono"',document.fonts),
    fontReady('400 25px Silkscreen',document.fonts),
  ])
  // Start the other material requests before painting. Neither a slow
  // avatar nor a webfont request should hold up an apartment load.
  await Promise.resolve()

  const face = new THREE.MeshBasicMaterial()
  let refreshClock
  // Defer the static image and canvas until the monitor is first visible.
  face.onBeforeRender = () => {
    const image = new Image()
    image.src = import.meta.env.BASE_URL + 'portrait-wallpaper.webp'
    refreshClock = bindPortraitWallpaper(clock, face, image)
    imageReady(image).then(() => refreshClock?.())
  }
  const main = texture(648, 270, () => {})
  let complete = false, dirty = true
  ready.then(() => {
    complete = dirty = true
    refreshClock?.()
  })
  return {
    main, portrait: face,
    bindMain(material) {
      material.onBeforeRender = () => {
        if (!dirty) return
        portrait(complete && avatar.naturalWidth ? avatar : null, main)
        dirty = false
      }
    },
  }
}
