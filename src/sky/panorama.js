import * as THREE from 'three'

// One 1.1 MiB strip viewed from both banks. Coordinates are angles around
// the window and heights above the water. Warm pixels double as night lights.
export function panorama(random) {
  const canvas = document.createElement('canvas')
  const width = canvas.width = 1536, base = canvas.height = 192
  const ctx = canvas.getContext('2d')
  function rect(color,x,y,w,h) {
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x),base-Math.round(y+h),Math.round(w),Math.round(h))
  }
  const light = '#ffbb63'
  function tower(x,w,h,shade,cap=false) {
    const face = Math.round(w*.67)
    rect(shade,x,0,w,h)
    rect('#dae8ed6a',x+face,0,w-face,h)
    rect('#cbdfe8',x,h-1,w,1)
    if (cap) rect(shade,x+2,h,w-4,3)
    for (let y=1; y<h-1; y+=3) {
      rect('#24395f45',x,y,w,1)
      for (let i=1; i<w-1; i+=3) {
        if (random()<.23) rect(light,x+i,y,1,1)
      }
    }
  }
  for (let x=-5; x<width; x+=7+random()*10) {
    const a = (x-width/2)/450
    const cluster = Math.exp(-7*a*a) + Math.exp(-22*(a+.65)**2)
    const h = 18+random()*(32+44*cluster)
    tower(x,12+random()*13,h,'#aabcca',true)
  }
  for (let x=-5; x<width; x+=12+random()*10) {
    const n = random()
    tower(x,11+random()*14,17+53*n*n,n<.4?'#5b7189':'#768ea6',random()<.4)
  }
  // Empire State Building setbacks and the four facets of One World Trade.
  const empire = 533
  for (const [w,h] of [[5,89],[9,78],[12,74],[17,65],[22,48]]) {
    tower(empire-w/2,w,h,'#7e818a')
    rect(light,empire-w/2,h,w,1)
  }
  rect('#526985',empire,89,1,15)
  rect(light,empire,90,1,7)
  const center = 741
  for (let y=0; y<130; y++) {
    const r = Math.round(13-y*.035), edge = Math.round(-12+y*.16)
    rect(y%3?'#7695ac':'#587795',center-r,y,r+edge,1)
    rect(y%3?'#b0c9d5':'#91a9bd',center+edge,y,r-edge+1,1)
    rect('#dfedee',center+r,y,1,1)
    if (y%3===0) rect(light,center-r+random()*2*r,y,2,1)
  }
  rect('#516a86',center-4,130,9,4)
  rect('#657b90',center-1,134,3,11)
  rect('#385778',center,145,1,23)
  rect('#ff8660',center-1,167,3,2)
  for (const [x,h,w] of [[655,73,20],[684,62,23],[708,71,22],[763,51,22],[796,85,20],[831,69,17],[893,77,15]]) {
    tower(x-w/2,w,h,'#4f6c84',true)
    rect('#577890',x-w*.28,h+3,w*.56,5)
  }
  for (let x=-3; x<width; x+=8+random()*6) {
    tower(x,10+random()*6,6+random()*22,random()<.5?'#42596c':'#4b677d')
  }
  rect('#455366',0,0,width,4)
  for (let x=0; x<width; x+=3) rect(light,x,2,random()*2,1)
  const texture = new THREE.CanvasTexture(canvas)
  texture.generateMipmaps = false
  texture.minFilter = THREE.LinearFilter
  return texture
}
