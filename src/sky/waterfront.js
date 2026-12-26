import * as THREE from 'three'
import { ferryPose, ferrySchedule } from './ferrySchedule.js'

// Flat faces, one palette and one draw for the waterfront. Only the seven
// traffic poses and the clock change when a window is in view.
export function waterfront(uniforms,random) {
  const positions=[], colors=[], indices=[], actors=[]
  const poses = Array.from({length:8},()=>new THREE.Matrix4())
  let actor = 0
  function face(color,a,b,c,d,windows=0) {
    const n=positions.length/3
    for (const p of [a,b,c,d]) {
      positions.push(...p)
      colors.push(color>>16,(color>>8)&255,color&255,windows)
      actors.push(actor)
    }
    indices.push(n,n+1,n+2,n,n+2,n+3)
  }
  function deck(color,x,z,y,w,d) {
    face(color,[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2])
  }
  function block(color,x,z,y,w,h,d,windows=0) {
    const a=x-w/2,b=x+w/2,p=z+d/2,q=z-d/2
    face(color,[a,y,p],[b,y,p],[b,y+h,p],[a,y+h,p],windows)
    face(color,[b,y,q],[a,y,q],[a,y+h,q],[b,y+h,q],windows)
    for (const i of [a,b]) face(color,[i,y,p],[i,y,q],[i,y+h,q],[i,y+h,p],windows)
    deck(color,x,z,y+h,w,d)
  }
  const bank=-118, water=-120.4
  const glass=0x638699, steel=0x47566b, gold=0xffbf65, white=0xf2eae0
  const stone=0xc7b9a1, grass=0x7d955f
  deck(0x79896a,0,-46,bank,950,172)
  deck(stone,0,-126,bank+.17,950,12)
  deck(stone,0,-101,bank+.17,340,4)
  deck(stone,0,-66,bank+.17,340,4)
  deck(stone,0,-24,bank+.17,340,24)
  deck(steel,0,-24,bank+.4,340,14)
  for(let i=-12;i<=12;i++) deck(0xf9e7ac,i*11,-24,bank+.62,6,.4)
  for(const x of [-29,29]) {
    deck(stone,x,-76,bank+.2,7,95)
    deck(0x4c6657,x,-76,bank+.35,.6,83)
    for(let i=0;i<7;i++) deck(white,x,-18-i*2,bank+.85,4,1)
  }
  for (const [x,z,w,d] of [[0,-170,26,76],[33,-200,40,16],[60,-155,50,10],[47,-140,12,21],[212,-1060,67,40]]) {
    deck(0x995f45,x,z,bank,w,d)
    deck(0xc79068,x,z,bank+.65,w-1.8,d-1.8)
  }
  // Ferry canopy, overlook benches and a planted strip along the pier.
  block(0x648697,48,-151,bank,19,4,6)
  deck(white,48,-151,bank+4.5,20,7)
  deck(grass,-6,-168,bank+1,9,58)
  for(let i=0;i<6;i++){
    const z=-146-i*9
    deck(steel,8,z,bank+1,2,5)
    deck(gold,11,z,bank+3,1.2,1.2)
    block(0x78914b,-6,z,bank+1,5,2.5,5)
  }
  // Katyn memorial and the two angled approaches from the promenade.
  const plaza=bank+.6
  deck(stone,0,-65,plaza,8,111)
  for(const side of [-1,1]) {
    face(stone,[side*23,plaza,-120],[side*29,plaza,-120],[side*5,plaza,-91],[0,plaza,-91])
    face(stone,[side*23,plaza,-34],[side*29,plaza,-34],[side*4,plaza,-63],[0,plaza,-63])
  }
  for(let j=0;j<16;j++) {
    const edge=(i,r)=>[Math.cos(i*Math.PI/8)*r,plaza+.25,-90+Math.sin(i*Math.PI/8)*r]
    face(0xd7cdba,edge(j,13),edge(j+1,13),edge(j+1,0),edge(j,0))
  }
  block(0xa29080,0,-90,plaza,7,1,7)
  block(0x4e5957,0,-90,plaza+1,2.5,8,2.5)
  for (let i=-9;i<=9;i++) {
    const x=i*15
    if (Math.abs(i)>2 && i%3===0) deck(stone,x+7,-78,bank+.21,5,95)
    for(const z of [-116,-96,-78,-56,-40]) {
      const px=x+2+random()*9
      if (Math.abs(px)<14 && z<-70) continue
      const r=3+random()*3
      const tint=random()<.5?0x64855c:0x8d9c5a
      deck(0x4b654f,px+2,z,bank+.44,1.7*r,1.7*r)
      const top=[px,bank+2.2*r,z], near=[px,bank+4,z+r], far=[px,bank+4,z-r]
      const left=[px-r,bank+4,z], right=[px+r,bank+4,z]
      face(tint,left,far,right,top)
      face(0x365347,left,near,right,top)
    }
    const z=-131
    face(steel,[x,bank,z],[x+.45,bank,z],[x+.45,bank+6,z],[x,bank+6,z])
    deck(gold,x,z,bank+6,1.4,1.4)
    if (Math.abs(i)>2 && i%3===0) {
      const height=14+random()*21
      block(0xa59b95,x,-49,bank,24,height,27,255)
      block(steel,x,-49,bank+height,11,2,6)
    }
  }
  for(const [x,z,w,h,d] of [[-120,-150,52,151,48],[-117,-82,42,145,38],[-168,-179,38,122,30],
    [-204,-121,54,131,57],[-65,-171,42,15,42],[154,-94,49,135,51],[212,-70,63,95,55]]) {
    block(0xbbb9ac,x,z,bank,w,10,d)
    block(glass,x,z,bank+10,w-4,h-10,d-5,255)
    block(0xd4d7d0,x,z,bank+h,w-3,1.5,d-4)
    block(steel,x,z,bank+h+1.5,w*.52,4,d*.5)
  }
  // One synchronized cross-river shuttle and four continuous lanes.
  const lanes = [[270,.04,7.4,-41],[374,-.04,-10.3,123],[468,.036,3.2,-149],[615,.073,-8.3,174]]
  for (actor=1;actor<=5;actor++) {
    const length = [0,34,34,17,22,34][actor], radius=length*.14
    const color = actor===3?gold:actor===4?0xb54d3a:white
    block(steel,0,0,0,length,2,2*radius)
    block(color,-1,0,2,length*.81,1.6,1.83*radius)
    block(0x294460,1,0,3.6,length*.64,2,1.62*radius)
    deck(color,1,0,5.7,length*.68,1.76*radius)
    block(0x66768a,-2,0,5.7,3,1.3,2)
    deck(gold,length*.31,0,6,1.3,1.3)
    if (actor!==1) for (const side of [-1,1]) {
      face(0xa4c8d3,[-length*.44,0,0],[-length*.5,0,side*radius],
        [-length*1.7,0,side*radius*2.7],[-length,0,side*radius*.9])
    }
  }
  actor=6
  block(white,0,0,0,42,4,4)
  deck(white,0,0,2,7,41)
  block(0xd04d33,-17,0,4,5,6,1)
  actor=7
  block(steel,0,0,0,8,3,3)
  block(0xba5847,-7,0,2,7,1.4,.8)
  block(0x293345,0,0,4,14,.36,1)
  actor=8
  for(let i=0;i<30;i++) {
    const x=random()*260-130, z=i%2?-129:-125
    face([0x294363,0x823346,0xefd7b8][i%3],[x,bank,z],[x+.7,bank,z],[x+.7,bank+2,z],[x,bank+2,z])
  }
  const geometry=new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  geometry.setAttribute('paint',new THREE.Uint8BufferAttribute(colors,4,true))
  geometry.setAttribute('actor',new THREE.Uint8BufferAttribute(actors,1))
  geometry.setIndex(indices)
  const material = new THREE.ShaderMaterial({
    uniforms:{...uniforms,poses:{value:poses}},
    side:THREE.DoubleSide,
    vertexShader:`
      uniform mat4 poses[8];
      uniform vec3 phase,mist;
      uniform float gloom,fog,time;
      attribute float actor;
      attribute vec4 paint;
      varying vec3 color, panel;
      void main() {
        vec4 p = vec4(position,1.);
        if (actor>7.5) {
          float speed = position.z<-127. ? 1.3 : -1.65;
          p.x = mod(position.x+time*speed+130.,260.)-130.;
        } else if (actor>0.) {
          p = poses[int(actor)]*p;
        }
        gl_Position = projectionMatrix * modelViewMatrix * p;
        gl_Position.z = gl_Position.w-.09;
        float lamp = step(.5,paint.r-paint.b);
        vec3 tint = vec3(phase.x)+vec3(1.,.72,.68)*phase.y+vec3(.18,.23,.39)*phase.z;
        color = mix(paint.rgb*tint*(1.-.21*gloom),paint.rgb,lamp);
        color = mix(color,mist,fog*smoothstep(55.,500.,length(p.xyz)));
        panel=vec3((p.x+p.z)/2.6,p.y/3.26,paint.a);
      }`,
    fragmentShader:`
      varying vec3 color, panel;
      uniform sampler2D noiseMap;
      uniform vec3 phase;
      void main(){
        vec3 tint=color;
        if (panel.z>.5) {
          vec2 edge = step(vec2(.082,.17),fract(panel.xy));
          float windowLight = step(.75,texture2D(noiseMap,(floor(panel.xy)+.5)/64.).r);
          tint = color*(.55+.45*edge.x*edge.y);
          tint += vec3(.96,.71,.42)*windowLight*edge.x*edge.y*(phase.z+.28*phase.y);
        }
        gl_FragColor=vec4(tint,1.);
      }`,
  })
  const mesh = new THREE.Mesh(geometry,material)
  mesh.name = 'Newport, ferries and flights'
  const shuttle={}
  function update(time) {
    const {x,depth,heading}=ferryPose(time,shuttle)
    poses[1].makeRotationY(heading).setPosition(x,water,-depth)
    lanes.forEach(([d,slope,speed,start],i)=>{
      const range=Math.abs(speed)*ferrySchedule.period*(i===2?1:.25)
      const px=THREE.MathUtils.euclideanModulo(start+time*speed+range,2*range)-range
      poses[i+2].makeRotationY((speed<0?Math.PI:0)-Math.atan(slope)).setPosition(px,water,-d+slope*px)
    })
    const jet=((time+20)%50-25)*76, heli=((time+12)%66-33)*-29
    poses[6].makeRotationZ(.038).setPosition(jet,water+298+jet*.038,-610+jet*.14)
    poses[7].makeRotationY(Math.PI).setPosition(heli,water+164+heli*.012,-202-heli*.13)
  }
  return {mesh,update}
}
