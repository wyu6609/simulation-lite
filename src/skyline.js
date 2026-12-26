import * as THREE from 'three'
import { panorama } from './sky/panorama.js'
import { waterfront } from './sky/waterfront.js'

// Depth is reserved behind the apartment, even with a short indoor far clip.
// The 1.36 km skyline has the correct parallax without a second camera.
// Direct sRGB output matches the unprocessed default framebuffer.
function horizon(uniforms) {
  const positions = [], uvs = [], indices = []
  for (let i=0; i<=48; i++) {
    const a = (i/48-.5)*3.42
    for (const h of [-16000,0,16000]) {
      positions.push(1360*Math.sin(a),h-120.4,-1360*Math.cos(a))
      uvs.push(i/48,h/580)
    }
    if (i<48) for (const j of [i*3,i*3+1]) indices.push(j,j+3,j+1,j+1,j+3,j+4)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2))
  geometry.setIndex(indices)
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 p;
      void main() {
        p = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        gl_Position.z = gl_Position.w * .99999;
      }`,
    fragmentShader: `
      varying vec2 p;
      uniform sampler2D city, noiseMap;
      uniform vec3 phase, mist;
      uniform float clouds, gloom, drift, fog, time, waves;
      void main() {
        float day = phase.x, dusk = phase.y, night = phase.z;
        float x = (p.x-.59)*3.42;
        float y = abs(p.y);
        vec2 uv = vec2(p.x,y);
        vec3 color;
        float reflection = 1.;
        if (p.y>=0.) {
          vec3 horizon = vec3(.98,.93,.85)*day+vec3(1.,.68,.44)*dusk+vec3(.22,.26,.45)*night;
          vec3 top = vec3(.16,.43,.75)*day+vec3(.25,.18,.44)*dusk+vec3(.018,.035,.108)*night;
          color = mix(horizon,top,smoothstep(.0,2.6,y));
          color = mix(color,mist,.74*gloom);
          float glare = length(vec2(x, .426*y-.26-.32*day-.21*night));
          color += vec3(1.,.82,.59)*max(0.,1.-glare*3.)*(.41-.35*night)*(1.-gloom);
          color = mix(color,vec3(1.,.98,.87), (1.-smoothstep(.025,.028,glare))*(1.-gloom));
          // Lite uses fixed cloud positions; weather still controls cloud cover.
          vec2 cloudUV = vec2(p.x*.64,y*.19);
          float vapor = texture2D(noiseMap,cloudUV).r*.75 + texture2D(noiseMap,cloudUV*3.).g*.25;
          vec3 cloud = vec3(1.)*day+vec3(1.,.59,.56)*dusk+vec3(.18,.21,.33)*night;
          color = mix(color,cloud,.67*smoothstep(.70,.88,vapor+clouds*.25));
        } else {
          vec2 ripple = texture2D(noiseMap, vec2(p.x*1.6-drift,y*2.-time*.017)).rg-.5;
          ripple += .55*(texture2D(noiseMap, vec2(p.x*5.,y*7.+time*.043)).gr-.5);
          uv += ripple*vec2(.006,.092)*waves;
          uv.y = max(.01,uv.y);
          reflection = .58*(1.-smoothstep(.03,.79,y));
          color = vec3(.22,.43,.55)*day+vec3(.29,.26,.44)*dusk+vec3(.04,.09,.18)*night;
          color = mix(color,mist, .22*gloom+.18*reflection);
          color *= 1.+.22*ripple.x;
          float sunpath = max(0.,1.-8.*abs(x+ripple.y*.14));
          color += vec3(1.,.81,.59)*sunpath*smoothstep(.02,.55,ripple.x)*(.57*dusk+.1)*(1.-gloom);
        }
        if (y<1.) {
          vec4 tile = texture2D(city,uv);
          float lit = smoothstep(.02,.33,tile.r-tile.b);
          vec3 glass = tile.rgb*vec3(.95,.68,.84)+vec3(.12,.021,.02);
          vec3 windows = mix(tile.rgb*vec3(.19,.22,.34),tile.rgb,lit);
          color = mix(color,tile.rgb*day+glass*dusk+windows*night,reflection*tile.a);
        }
        gl_FragColor = vec4(mix(color,mist,fog*.95),1.);
      }`,
  })
  return new THREE.Mesh(geometry,material)
}

export function createSkyline(group) {
  let seed = 551
  const random = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const city = panorama(random)
  const noise = new THREE.DataTexture(Uint8Array.from({length:64*64*2},()=>random()*256),64,64,THREE.RGFormat)
  noise.minFilter = noise.magFilter = THREE.LinearFilter
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping
  noise.needsUpdate = true
  const uniforms = {
    city:{value:city}, noiseMap:{value:noise},
    time:{value:0}, drift:{value:0}, gloom:{value:0},
    fog:{value:0}, clouds:{value:0}, waves:{value:1},
    mist:{value:new THREE.Vector3()}, phase:{value:new THREE.Vector3()},
  }
  const sky = horizon(uniforms)
  sky.name = 'Manhattan and Hudson'
  const harbor = waterfront(uniforms,random)
  // Draw the occupied room first, then the promenade, then only the sky
  // fragments still visible between them. Disable near-camera culling.
  group.renderOrder = 20
  sky.renderOrder = 2
  sky.frustumCulled = harbor.mesh.frustumCulled = false
  group.add(sky,harbor.mesh)
  return function update(time,dt,weather,visible=true) {
    const {day,dusk,night,clouds,wind,windSpeed,rain,snow,fog} = weather
    uniforms.drift.value += dt*(.00019+.00035*wind)
    group.visible = visible
    if (!visible) return
    uniforms.time.value = time
    uniforms.phase.value.set(day,dusk,night)
    uniforms.mist.value.set(.73*day+.92*dusk+.22*night,.81*day+.69*dusk+.26*night,.88*day+.68*dusk+.42*night)
    uniforms.waves.value = 1+Math.min(.95,windSpeed*.07+rain*.5)
    uniforms.gloom.value = Math.max(fog,rain,snow,THREE.MathUtils.smoothstep(clouds,.45,1))
    uniforms.clouds.value = clouds
    uniforms.fog.value = fog
    harbor.update(time)
  }
}
