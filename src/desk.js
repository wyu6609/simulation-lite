import * as T from 'three'
import {batch,group,pane,shadows,ink,green,oak,white,wood} from './batch.js'
import {deskChair} from './navigation.js'
import {hammocks,hammockPost} from './hammocks.js'
const reduced=matchMedia('(prefers-reduced-motion: reduce)')

function curved(g){
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const a=p.getX(i)/1.8,r=1.8-p.getZ(i)
    p.setXYZ(i,r*Math.sin(a),p.getY(i),1.8-r*Math.cos(a))
  }
  return g
}
function monitors(root,b,maps){
  const frame=0x141523
  const primary=group(root,'Ultrawide',.015,1.114,.473)
  const screen=new T.Mesh(curved(new T.PlaneGeometry(.898,.374,16)),new T.MeshBasicMaterial({map:maps.main}))
  screen.name='Portfolio'
  screen.position.z=.002
  primary.add(screen)
  b.add(curved(new T.BoxGeometry(.925,.412,.045,16)),frame,.015,1.11,.4505,1,1,1)
  b.box(0xa7ffdf,.428,.918,.529,.009,.003,.006)
  const portrait=new T.Mesh(new T.PlaneGeometry(.339,.603),maps.portrait)
  const left=group(root,'Portrait display',-.625,1.156,.638,.49)
  portrait.position.set(.002,0,.002)
  left.add(portrait)
  b.box(frame,-.637,1.156,.616,.364,.634,.048,.49)
  for(const [x,y,z] of [[.015,1.114,.473],[-.625,1.156,.638]]){
    b.box(frame,x,.921,.332,.042,.326,.047)
    b.box(ink,x,.775,.332,.148,.03,.146)
    b.rod(ink,[x,1.071,.332],[x,y,z-.032],.034)
  }
  return {screen,portrait}
}

// The case stays a real inspection target even with the desk out of view.
function computer(root){
  const pc=group(root,'Gaming PC',.646,0,.71,-Math.PI/2)
  const b=batch(pc,'Steel chassis'), {box,cyl}=b
  const black=0x191925
  for(const y of [.045,.456])box(black,0,y,0,.456,.038,.279)
  box(ink,0,.251,-.124,.455,.39,.025)
  box(black,-.216,.251,0,.026,.39,.278)
  box(black,.218,.252,.129,.019,.406,.014)
  box(0x39394a,-.067,.28,-.091,.256,.306,.026)
  box(0x292835,-.028,.197,.002,.366,.068,.199)
  box(0x68e1f3,-.028,.213,.103,.327,.006,.006)
  for(let i=0;i<8;i++)box(0x514c60,-.165+.03*i,.189,.102,.011,.017,.007)
  for(let i=0;i<2;i++)box(i?0xb8a4ff:0xff8ab5,.016+i*.022,.35,-.045,.012,.133,.043)
  const fans=batch(pc,'Fan rotors')
  const rings=[[-.088,.327,.063],[.147,.348,.066],[.147,.198,.066],[-.1,.109,.04],[.018,.109,.04]]
  const spin=[]
  for(const [x,y,r] of rings){
    const z=y<.15?.055:-.026
    cyl(0x6652b7,x,y,z,r,.056,1,[Math.PI/2,0,0],12)
    b.face(y<.3?0x6cf6ee:0xe29afa,x,y,z+.041,r*.923)
    b.face(black,x,y,z+.049,r*.784)
    cyl(0xaba1d9,x,y,z+.053,r*.229,.015,1,[Math.PI/2,0,0])
    for(let i=0;i<6;i++){
      const a=Math.PI*i/3
      fans.box(0x8f8fb9,x+Math.cos(a)*r*.448,y+Math.sin(a)*r*.448,z+.054,r*.572,r*.122,.004,[0,0,a+.38])
    }
    spin.push({x,y})
  }
  b.finish()
  const rotor=fans.finish(), pos=rotor.geometry.attributes.position
  const rest=pos.array.slice(),vertices=pos.count/spin.length
  const glass=pane(pc,'Panoramic case glass',0,.251,.141,.455,.384)
  glass.material.opacity=.105
  const sideGlass=pane(pc,'Side glass',.23,.251,0,.274,.384,Math.PI/2)
  sideGlass.material.opacity=.14
  let last=-1
  function turn(time){
    if(reduced.matches || !pc.visible || time-last<.05)return
    last=time
    const cos=Math.cos(8*time), sin=Math.sin(8*time)
    for(let i=0;i<pos.count;i++){
      const {x,y}=spin[Math.floor(i/vertices)]
      const a=rest[i*3]-x,b=rest[i*3+1]-y
      pos.setXY(i,x+a*cos-b*sin,y+a*sin+b*cos)
    }
    pos.needsUpdate=true
  }
  return {glass,sideGlass,turn}
}

export function createDesk(scene,maps){
  const root=group(scene,'Workstation')
  const b=batch(root,'Desk'), {box,cyl,ball}=b, shade=shadows(root)
  const {screen,portrait}=monitors(root,b,maps)
  const {glass,sideGlass,turn}=computer(root)
  box(oak,0,.733,.6,2.1,.054,.84)
  box(wood,0,.709,.6,2.09,.024,.84)
  shade(0,.6,2.186,.96)
  for(const s of [-1,1]){
    box(ink,s*.941,.357,.58,.086,.69,.1)
    box(ink,s*.941,.036,.58,.106,.072,.674)
    const x=s===-1?-.871:.52,z=s===-1?.574:.484
    box(ink,x,.88,z,.144,.239,.15,.164*-s)
    for(const [dy,r] of [[.046,.032],[-.044,.048]]){
      cyl(0x10121f,x-.013*s,.884+dy,z+.081,r,.012,1,[Math.PI/2,-.164*s,0],10)
      cyl(0xb48d65,x-.013*s,.884+dy,z+.089,r*.49,.012,1,[Math.PI/2,-.164*s,0],8)
    }
  }
  box(ink,.702,.687,1.014,.202,.043,.049)
  box(0x82fff0,.657,.687,1.041,.053,.012,.003)
  box(0x383345,0,.763,.81,.984,.006,.388)
  // Low profile keycaps form one batch. An animated edge strip supplies RGB.
  box(ink,-.048,.774,.822,.352,.019,.132)
  for(let row=0;row<5;row++){
    const count=row===4?8:15
    for(let j=0;j<count;j++){
      const size=.336/count
      box(j===0&&row===0?0xe48773:(j<2||j>=count-2?0x746a8c:0xe2d5be),
        -.048+(j-(count-1)/2)*size,.79,.773+row*.024,size-.0025,.012,.021)
    }
  }
  const strip=new T.Mesh(new T.BoxGeometry(.342,.004,.008),new T.MeshBasicMaterial({color:0x84fbff}))
  strip.position.set(-.048,.781,.89)
  root.add(strip)
  ball(white,.275,.784,.821,.042,.034,.065,-.145)
  box(ink,.275,.815,.798,.008,.011,.021)
  cyl(white,-.375,.824,.805,.052,.117,1.03,null,12)
  cyl(0x733d28,-.375,.883,.805,.047,.004,1,null,12)
  b.add(new T.TorusGeometry(.031,.008,4,10),white,-.43,.832,.805,1,1,1)
  for(const x of [-.375,.275])shade(x,.82,.128,.14,.767)
  cyl(ink,hammockPost.x,.66,hammockPost.z,.041,1.32)
  box(wood,hammockPost.x,.037,hammockPost.z,.249,.074,.56)
  for(const {x,y,z,yaw} of hammocks){
    const a=yaw+Math.PI/2
    b.rod(ink,[hammockPost.x,y-.074,hammockPost.z],[x,y-.074,z],.026)
    box(wood,x,y-.076,z,.563,.047,.326,a)
    box(0xc18a72,x,y-.031,z,.525,.061,.307,a)
    for(const s of [-1,1])box(0xf3c68f,x+.253*s*Math.cos(a),y,z-.253*s*Math.sin(a),.056,.12,.327,a)
  }
  b.finish()
  const seat=group(root,'Desk chair',deskChair.x,0,deskChair.z)
  const base=batch(seat,'Chair base')
  base.cyl(ink,0,.25,0,.046,.476)
  for(let i=0;i<5;i++){
    const a=i*Math.PI*.4,x=Math.cos(a)*.318,z=Math.sin(a)*.318
    base.rod(ink,[0,.119,0],[x,.067,z],.032)
    base.ball(ink,x,.043,z,.044)
  }
  base.finish()
  shade(deskChair.x,deskChair.z,.727,.716)
  const chair=batch(seat,'Swivel cushion')
  chair.box(ink,0,.443,0,.557,.11,.506)
  chair.box(ink,0,.808,.239,.547,.733,.099,[-.083,0,0])
  chair.box(0x484355,0,.85,.195,.482,.59,.055,[-.083,0,0])
  chair.box(ink,0,1.165,.243,.388,.169,.108)
  for(const s of [-1,1]){
    chair.box(ink,s*.29,.542,0,.041,.195,.069)
    chair.box(ink,s*.29,.65,0,.061,.033,.24)
    chair.box(green,s*.234,.846,.169,.023,.559,.024,[-.083,0,0])
  }
  const cushion=chair.finish()
  shade.finish()
  return {root,screen,portrait,glass,sideGlass,cushion,
    update(time,inspect){
      if(!root.visible)return
      if(!reduced.matches)strip.material.color.setHSL(time*.15%1,.87,.63)
      if(inspect || glass.parent.visible)turn(time)
    },
    obstacles:[{x:0,z:.6,w:2.1,d:.84},hammockPost,deskChair]}
}
