import * as T from 'three'
import {batch,group,shadows,plant,white,wood,oak,ink,green,brass} from './batch.js'
import {laptop,islandSeat,stoolFootrest} from './island.js'
import {workspace} from './macbook.js'
import {texture,bindDisplayClock} from './displays.js'

const steel=0xb9c4ce
const dark=0x323344
function display(parent,name,x,y,z,w,h,map,pitch=0){
  const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
  panel.name=name
  panel.position.set(x,y,z)
  panel.rotation.set(pitch,Math.PI,0)
  parent.add(panel)
  return panel
}

// The microwave and range use the same Jersey City clock. Keep both faces
// in one draw and upload just their vertex colors when the minute changes.
function applianceClocks(parent,clock){
  const points=[],indices=[],segments=[]
  function led(x,y,z,w,h){
    const n=points.length/3
    points.push(x-w,y-h,z, x-w,y+h,z, x+w,y+h,z, x+w,y-h,z)
    indices.push(n,n+1,n+2,n,n+2,n+3)
    return n
  }
  const strokes=[[0,2],[1,1],[1,-1],[0,-2],[-1,-1],[-1,1],[0,0]]
  for(const [x,y,z] of [[.158,1.868,7.042],[.559,.796,6.801]]){
    for(const dy of [-.009,.009])led(x,y+dy,z,.003,.003)
    for(const [column,offset] of [.05,.018,-.018,-.05].entries()){
      for(const [bit,[dx,dy]] of strokes.entries()){
        const n=led(x+offset-dx*.01,y+dy*.01,z,dx?.0025:.009,dx?.008:.0025)
        segments.push({n,column,mask:1<<bit})
      }
    }
  }
  const geometry=new T.BufferGeometry()
  const colors=new T.BufferAttribute(new Uint8Array(points.length),3,true)
  const on=new T.Color(0x86fff2),off=new T.Color(0x314450)
  for(let i=0;i<colors.count;i++)colors.setXYZ(i,on.r,on.g,on.b)
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geometry.setAttribute('color',colors)
  geometry.setIndex(indices)
  const lights=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true}))
  lights.name='Light fixtures'
  parent.add(lights)
  const numerals=[0x3f,0x06,0x5b,0x4f,0x66,0x6d,0x7d,0x07,0x7f,0x6f]
  clock.onMinute(value=>{
    const digits=value.replace(/\D/g,'').padStart(4)
    for(const {n,column,mask} of segments){
      const color=(numerals[digits[column]] & mask) ? on : off
      for(let i=n;i<n+4;i++)colors.setXYZ(i,color.r,color.g,color.b)
    }
    colors.needsUpdate=true
  })
}

export function kitchen(scene,block,fixtures,clock){
  const island=group(scene,'Island')
  const b=batch(island,'Kitchen island'), shade=shadows(island)
  block(0,5.25,2.67,1.024)
  shade(0,5.25,2.93,1.23)
  b.box(wood,0,.452,5.34,2.57,.854,.748)
  for(let i=0;i<5;i++){
    const x=(i-2)*.51
    b.box(oak,x,.478,5.721,.497,.768,.05)
    b.box(ink,x,.789,5.76,.169,.019,.027)
  }
  b.box(0xffe9cc,0,.8955,5.25,2.67,.07,1.024)
  b.box(steel,.248,.935,5.332,.707,.01,.48)
  b.box(0x546679,.248,.942,5.332,.64,.009,.418)
  b.cyl(steel,.248,.952,5.332,.055,.01)
  for(const [y,z,h] of [[1.09,5.08,.323],[1.212,5.325,.114]])b.cyl(steel,.248,y,z,.019,h)
  b.box(steel,.248,1.253,5.203,.035,.036,.268)
  for(const s of [-1,1])b.cyl(steel,.248+s*.124,.982,5.08,.031,.11)
  b.cyl(white,.986,.999,5.436,.114,.136,1.89)
  for(let i=0;i<7;i++)b.ball([0xec634b,0xc5d55a,0xffbb37][i%3],.986+Math.sin(i*2.39)*.116,1.079+i*.006,5.436+Math.cos(i*2.39)*.112,.073)
  b.cyl(green,-1.142,1.005,5.041,.069,.147)
  b.cyl(0x59372f,-1.142,1.08,5.041,.056,.008)
  b.box(green,-1.215,1.018,5.041,.06,.065,.031)
  for(const {x,z} of [islandSeat,{x:.806,z:4.579}]){
    if(x<0)block(x,z+.087,.57,.66)
    else block(x,z,.431,.414)
    shade(x,z,.55,.52)
    for(const i of [-1,1])for(const j of [-1,1])b.rod(ink,[x+i*.173,.012,z+j*.165],[x+i*.108,.638,z+j*.108],.017)
    b.add(new T.TorusGeometry(stoolFootrest.radius,.014,4,10),brass,x,stoolFootrest.y,z,1,1,1,[Math.PI/2,0,0])
    b.cyl(wood,x,.631,z,.211,.07)
    b.cyl(green,x,.684,z,.215,.061)
  }
  const {x,y,z}=laptop
  b.box(steel,x,y+.007,z,.356,.014,.236)
  b.box(ink,x,y+.016,z+.036,.326,.005,.112)
  for(let i=0;i<5;i++)b.box(0x626171,x,y+.019,z-.007+i*.022,.318,.002,.003)
  b.box(0x8a939e,x,y+.015,z-.064,.15,.002,.082)
  b.box(steel,x,y+.126,z+.141,.356,.23,.008,[.24,0,0])
  b.box(dark,x,y+.126,z+.135,.349,.223,.004,[.24,0,0])
  b.ball(white,x,y+.126,z+.148,.02,.02,.005)
  if(clock && typeof document!=='undefined'){
    const map=texture(320,200,c=>{c.scale(.4,.4);workspace(c,800,500)})
    const lcd=display(island,'Laptop screen',x,y+.126,z+.131,.34,.211,map,.24)
    bindDisplayClock(lcd.material,clock,value=>{
      const c=map.image.getContext('2d')
      c.fillStyle='#222333'
      c.fillRect(709,0,91,20)
      c.fillStyle='#fff'
      c.font='bold 12px sans-serif'
      c.fillText(value,718,14)
      map.needsUpdate=true
    })
  }
  b.finish()
  shade.finish()

  const root=group(scene,'Kitchen')
  const k=batch(root,'Kitchen cabinets',fixtures),{box,cyl}=k
  block(0,7.267,6.8,.666)
  block(-2.82,7.181,1.044,.838)
  k.circuit('kitchen',.49)
  box(wood,.552,.455,7.285,5.678,.882,.62)
  box(white,.552,.901,7.267,5.678,.061,.687)
  box(0xe8d9be,.552,1.253,7.572,5.678,.046+.62,.042)
  for(let i=0;i<4;i++)box(white,.552,.99+i*.145,7.545,5.678,.013,.02)
  for(let i=0;i<7;i++){
    if(i===3)continue
    const a=.559+(i-3)*.81
    box(0xfff3dc,a,.489,6.96,.798,.751,.059)
    box(ink,a,.804,6.915,.241,.024,.048)
    box(0xf6dfbe,a,2.045,7.363,.807,.95,.455)
    for(const s of [-1,1]){
      box(white,a+s*.203,2.05,7.122,.389,.928,.035)
      box(brass,a+s*.056,1.84,7.086,.023,.214,.049)
    }
  }
  box(steel,.559,.489,6.883,.81,.864,.132)
  box(dark,.559,.41,6.811,.732,.498,.019)
  box(steel,.559,.679,6.773,.731,.041,.069)
  box(dark,.559,.796,6.814,.239,.081,.02)
  for(const s of [-1,1])for(const j of [1,2]){
    cyl(ink,.559+s*.201,.934,6.883+j*.256,.112,.017)
    cyl(dark,.559+s*j*.145,.793,6.793,.042,.033,1,[Math.PI/2,0,0])
  }
  box(steel,.559,1.87,7.291,1.013,.507,.468)
  box(ink,.651,1.862,7.045,.623,.423,.018)
  box(dark,.158,1.862,7.055,.179,.423,.021)
  for(const row of [0,1,2])for(const col of [-1,0,1]){
    box(steel,.158+col*.044,1.801-row*.041,7.042,.029,.016,.009)
  }
  box(white,.559,2.319,7.296,.804,.387,.398)
  if(clock)applianceClocks(root,clock)
  plant(k,2.85,.939,7.22,.97)
  box(ink,-1.52,1.149,7.345,.297,.428,.284)
  box(steel,-1.52,1.299,7.156,.295,.094,.128)
  cyl(white,-1.52,1.026,7.121,.076,.176)
  cyl(oak,1.862,1.049,7.343,.11,.222)
  for(let i=-1;i<2;i++)k.rod(wood,[1.862,1.09,7.343],[1.862+i*.133,1.369,7.343],.016)
  box(white,-2.819,2.298,7.315,1.072,.398,.547)
  box(white,-3.195,2.666,7.482,.183,.224,.164)
  box(ink,-2.966,2.656,7.503,.213,.198,.122)
  k.circuit('kitchen',.13)
  cyl(0xfff6cd,0,2.802,6.286,.28,.079)
  for(const a of [-1.09,2.194])box(0xffe699,a,1.563,7.221,2.38,.025,.081)
  k.circuit()
  box(white,3.377,1.212,6.639,.052,.174,.131)
  box(ink,3.343,1.212,6.639,.017,.083,.056)
  k.finish()
  const leds=batch(root,'Fios indicators')
  for(let i=0;i<4;i++)leds.box(0x5cffe2,-3.037+.035*i,2.692,7.431,.017,.012,.019)
  const signal=leds.finish()
  signal.userData.solid=false
  root.userData.update=time=>{signal.visible=time%1.1>.085}
}
