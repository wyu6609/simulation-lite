import {AdditiveBlending, BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial, DoubleSide} from 'three'
import {batch,shadows,plant,group,pane,wood,oak,ink,white,brass,green} from './batch.js'
import {layout} from './entryLayout.js'
import {bed,bedroomDesk} from './bedroomLayout.js'
import {createPocket,createBedroomPocket,drawPocket,drawBedroomPocket,bathroomDoorX,bedroomDoorX} from './pocket.js'
import {treeTops} from './roaming.js'
import {windowHammock} from './catPole.js'
import {kitchen} from './kitchen.js'

const ivory=0xf8eada, walnut=0x774637, stone=0xa7bdc4
const sides=[-1,1]

// The same dimensions drive drawing and collision. Moving objects keep
// their own transforms, even when the rest of the room is one mesh.
export function createInterior(scene,clock,pocket=createPocket(),fixtures,bedroomPocket=createBedroomPocket()){
  const obstacles=[]
  function block(x,z,w,d){obstacles.push({x,z,w,d})}
  const shell=batch(scene,'Apartment',fixtures)
  const {box,cyl}=shell
  const {exitX,exitWall,landingLeft,landingRight,closetZ,laundryZ,laundryWidth,laundrySweep}=layout
  function wall(x,z,w,d,color=ivory){
    box(color,x,1.425,z,w,2.85,d)
    box(white,x,.055,z,w+.016,.11,d+.016)
    block(x,z,w,d)
  }
  wall(-3.46,3.8,.12,7.6)
  wall(.05,7.66,6.9,.12)
  wall(6.245,8.66,2.45,.12)
  wall(exitX,exitWall+.06,landingRight-landingLeft,.12)
  wall(2.24,8.41,.12,1.62)
  wall(2.24,11.07,.12,.1)
  block(landingLeft+.075,closetZ,.35,1.8)
  wall(3.45,1.125,.1,2.25)
  wall(3.45,4.085,.1,1.07)
  wall(3.45,6.99,.1,1.22)
  wall(9.41,2.115,.12,4.23)
  wall(7.41,6.415,.12,4.37,white)
  wall(6.425,4.29,5.85,.12)
  wall(4.96,4.905,.12,1.11)
  wall(4.96,7.66,.12,2.28)
  wall(4.96,10.56,.12,1.12)
  block(landingRight-laundrySweep/2,laundryZ,laundrySweep,laundryWidth)
  block(2.975,-.05,12.75,.1)
  for(const [x,z,d] of [[3.45,2.9,1.30],[4.96,5.99,1.06],[3.45,5.5,1.76]]){
    box(ivory,x,2.55,z,.12,.6,d)
    box(white,x,2.23,z,.16,.085,d+.15)
    for(const s of sides)box(white,x,1.11,z+s*(d/2+.025),.158,2.22,.06)
  }
  for(const [name,draw,door] of [['Bathroom door',drawPocket,pocket],['Bedroom door',drawBedroomPocket,bedroomPocket]]){
    const part=batch(group(scene,name),name+' panel')
    draw({box:(...args)=>part.box(...args.slice(0,7))})
    part.finish()
    obstacles.push(door.obstacle)
  }
  // Entry is a solid, trimmed door. Nothing beyond it can be loaded.
  box(0xb8aca5,exitX,1.12,11.096,1.29,2.3,.045)
  box(white,exitX,1.115,11.073,1.14,2.23,.08)
  for(const [y,h] of [[.54,.76],[1.56,1.02]]){
    box(0xdcccc2,exitX,y,11.028,.91,h,.018)
    box(white,exitX,y,11.018,.856,h-.055,.018)
  }
  cyl(ink,exitX,1.56,11.002,.022,.03,1,[Math.PI/2,0,0])
  box(brass,exitX+.475,1,11.01,.08,.22,.065)
  box(ink,exitX+.42,1,10.95,.17,.035,.06)

  // Connected floor and ceiling sections. A few long inset seams
  // provide perspective, with no texture lookup or repeating tile maps.
  for(const [x1,x2,z1,z2] of [[-3.4,3.5,0,4.6],[-3.4,3.5,4.6,7.6],[3.5,9.35,0,4.35],[3.5,4.9,4.35,7.6],[2.3,4.9,7.6,11.12],[5.02,7.35,4.35,8.6],[4.9,5.02,4.35,8.6]]){
    const width=x2-x1, depth=z2-z1, bath=x1===5.02
    shell.slab(0xfff1dc,(x1+x2)/2,2.88,(z1+z2)/2,width,.06,depth,true)
    const count=Math.ceil(width/(bath?.485:.32))
    const swatch=bath?[0xc9cdca,0xd3d7d1]:[0xc8926b,0xd49c72,0xcf986f,0xd7a37d,0xc99670]
    for(let i=0;i<count;i++){
      const x=x1+(i+.5)*width/count
      if(bath) shell.circuit('bath',.54)
      else if(z1===4.6) shell.circuit(x < -2.55 ? 'reading':'kitchen',x < -2.55 ? .80 : .67)
      else if(z1===0 && x1===3.5 && Math.abs(Math.abs(x-bed.x)-1.31)<.56) shell.circuit(x<bed.x?'bedLeft':'bedRight',.87)
      else shell.circuit()
      shell.slab(swatch[i%swatch.length],x,bath?-.011:-.025,(z1+z2)/2,width/count,.05,depth)
    }
    shell.circuit()
  }
  box(oak,bedroomDoorX,.00825,2.9,.15,.0165,1.3)
  box(stone,bathroomDoorX,.009,5.99,.155,.018,1.06)
  for(const x of [-3.35,-1.85,-.505,1.61,3.36,3.56,5.55,6.32,8.42,9.28]){
    box(ink,x,1.42,.034,.053,2.84,.064)
  }
  for(const y of [.075,2.76])box(ink,2.975,y,.035,12.75,.15,.07)
  for(const x of [-3.24,3.27,3.63,9.23]){
    for(let k=0;k<4;k++)box(k%2?0xe7c9a3:0xf9e2bd,x+(k-1.5)*.054,1.48,.118+(k%2)*.045,.062,2.68,.08)
  }
  for(const [x,z] of [[0,3],[3.6,8.15],[6,2.1]]){
    cyl(brass,x,2.825,z,.228,.048)
    cyl(white,x,2.791,z,.202,.038)
  }
  landing(scene,block,shell)
  shell.finish()
  if(fixtures) lightHalos(scene,fixtures)
  lounge(scene,block,fixtures)
  kitchen(scene,block,fixtures,clock)
  bedroom(scene,block,fixtures)
  bathroom(scene,block,fixtures)
  return obstacles
}

// Each fixture contributes a soft pool of light on a wall or the floor.
// All five fades share one untextured draw. A toggle changes one RGB value.
function lightHalos(scene,fixtures){
  const points=[],colors=[],indices=[],centers=[]
  function pool(name,x,y,z,w,h,axis){
    const start=points.length/3
    centers.push([name,colors.length])
    points.push(x,y,z)
    colors.push(.23,.124,.048,.56)
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6, dx=w*Math.cos(a), dy=h*Math.sin(a)
      points.push(x+(axis==='x'?0:dx),y+(axis==='y'?0:dy),z+(axis==='x'?dx:axis==='y'?dy:0))
      colors.push(0,0,0,0)
      indices.push(start,start+i+1,start+(i+1)%12+1)
    }
  }
  pool('reading',-3.393,1.54,4.91,.74,.92,'x')
  for(const s of sides) pool(s<0?'bedLeft':'bedRight',bed.x+s*1.31,.99,4.076,.56,.75,'z')
  pool('kitchen',0,.005,6.29,1.87,.67,'y')
  pool('bath',6.09,.019,6.34,.94,1.03,'y')
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(points,3))
  g.setAttribute('color',new Float32BufferAttribute(colors,4))
  g.setIndex(indices)
  for(const [key,offset] of centers) fixtures.bind(key,g.attributes.color,[offset,0,0,0])
  const halos=new Mesh(g,new MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:DoubleSide,blending:AdditiveBlending}))
  halos.material.forceSinglePass=true
  halos.name='Light halos'
  scene.add(halos)
}

function lounge(scene,block,fixtures){
  const b=batch(scene,'Lounge',fixtures), {box,cyl,ball}=b, shade=shadows(scene)
  block(-2.91,2.32,.94,2.35)
  shade(-2.91,2.32,1.15,2.56)
  box(0x375b5e,-2.92,.246,2.32,.918,.252,2.35)
  box(0x42696a,-3.26,.61,2.32,.22,.75,2.32)
  for(let i=-1;i<=1;i++){
    const z=2.32+i*.666
    box(0x658e85,-2.82,(i===1?.512:.46)-.0745,z,.76,.149,.651)
    box(0x5b817d,-3.09,.754,z,.19,.53,.648,[0,0,.15])
  }
  for(const s of sides){
    box(0x4b7671,-2.91,.514,2.32+s*1.087,.94,.42,.175)
    box(s===1?0xe6a451:0xf3d1ac,-2.88,.715,2.32+s*.81,.175,.425,.4,[s*.27,s*.29,.33])
  }
  // Cut-paper landscape above the cushions.
  box(walnut,-3.363,1.75,2.32,.058,1.1,1.82)
  box(white,-3.326,1.75,2.32,.024,1.03,1.74)
  box(0xf8c99d,-3.307,1.75,2.32,.018,.87,1.6)
  cyl(0xfa7246,-3.29,1.9,2.02,.208,.02,1,[0,0,Math.PI/2],16)
  for(let i=0;i<16;i++){
    const h=.26+.116*Math.sin(i*.5)+.06*Math.cos(i*1.032)
    box(0x6f8578,-3.28,1.315+h/2,1.57+i*.1,.014,h,.10)
    box(0x2f5355,-3.27,1.315+(.36-h*.6)/2,1.57+i*.1,.015,.36-h*.6,.1)
  }
  for(let j=0;j<2;j++){
    const {x,y,z}=treeTops[j]
    block(-2.916,j?4.02:.618,.69,.68)
    shade(x,z,.8,.72)
    box(wood,x,.04,z,.66,.08,.66)
    cyl(oak,x,y/2,z,.079,y)
    for(const s of sides)box(s===1?green:0xdf9862,x+s*.109,y*.465+s*.18,z,.467,.065,.4)
    cyl(wood,x,y-.089,z,.32,.08)
    cyl(0xffdeb2,x,y-.03,z,.31,.06)
  }
  block(2.95,1.37,.8,1.3)
  block(windowHammock.x,.273,.7,.546)
  cyl(oak,3.065,1.425,1.36,.075,2.85)
  for(const {x,y,z} of [treeTops[2],windowHammock,{x:3.025,y:.515,z:1.75},{x:3.025,y:1.665,z:1.75},{x:2.95,y:2.24,z:1.10}]){
    b.rod(wood,[3.065,y-.13,1.36],[x,y-.064,z],.043)
    cyl(green,x,y-.07,z,.266,.082)
    cyl(0xffdeb2,x,y-.018,z,.256,.036)
  }
  block(-3.111,4.91,.398,.413)
  cyl(ink,-3.111,.026,4.91,.197,.052)
  cyl(brass,-3.111,.754,4.91,.022,1.48)
  b.circuit('reading')
  cyl(0xffdf9c,-3.111,1.552,4.91,.246,.39,.77)
  ball(0xffefbd,-3.111,1.427,4.91,.109)
  b.finish()
  shade.finish()
}

function bedroom(scene,block,fixtures){
  const root=group(scene,'Bedroom')
  const b=batch(root,'Bedroom furniture',fixtures), {box,cyl}=b, shade=shadows(root)
  const {x,z,w,d}=bed
  block(x,z,w,d)
  box(0xf4dbaf,x,.012,z-.6,3.16,.024,2.1)
  for(const s of sides)for(const u of [1.44,1.49])box(0xb17b57,x+s*u,.026,z-.6,.024,.006,2.1)
  shade(x,z,2.2,2.42,.03)
  box(wood,x,.283,z,w,.454,d)
  box(0x517369,x,1.15,4.19,3.25,2.3,.072)
  box(walnut,x,.76,4.09,2.13,1.054,.096)
  box(white,x,.566,z,w+.04,.25,d)
  box(0xe3b38b,x,.706,z-.285,w+.084,.135,1.663)
  box(0xf9e6c8,x,.783,z+.455,w+.10,.086,.276)
  box(green,x,.789,z-.68,w+.112,.046,.39)
  for(const s of sides){
    box(white,x+s*.459,.769,3.825,.824,.17,.414,[-.18,0,0])
    const nx=x+s*1.31
    block(nx,3.84,.56,.48)
    box(oak,nx,.306,3.84,.56,.504,.48)
    box(brass,nx,.407,3.59,.147,.029,.023)
    cyl(wood,nx,.69,3.84,.068,.269,.6)
    b.circuit(s<0?'bedLeft':'bedRight',.22)
    cyl(0xffdd99,nx,.97,3.84,.185,.31,.79)
    for(let i=0;i<4;i++)box(oak,nx+s*(i-1.5)*.121,1.424,4.131,.096,2.846,.062)
    b.circuit()
  }
  box(oak,x,1.9,4.116,1.829,.648,.05)
  box(0xe69476,x,1.9,4.08,1.764,.58,.031)
  cyl(0xffe0a1,x+.28,1.95,4.054,.198,.03,1,[Math.PI/2,0,0],16)
  box(0x444b57,x,1.686,4.045,1.764,.152,.022)
  block(4.59,3.99,1.64,.48)
  box(walnut,4.59,1.16,3.99,1.64,2.32,.48)
  for(let i=0;i<4;i++){
    box(oak,3.975+i*.41,1.17,3.73,.397,2.23,.055)
    box(brass,3.975+i*.41+(i%2?-.149:.149),1.12,3.68,.022,.296,.057)
  }
  block(x,.43,1.92,.54)
  box(oak,x,.28,.43,1.92,.49,.54)
  for(let i=0;i<3;i++)box(white,x-.64+i*.64,.278,.708,.618,.392,.044)
  plant(b,x-.56,.528,.41,.85)
  block(8.93,.7,.46,.46)
  plant(b,8.93,0,.7,1.94)
  const t=bedroomDesk
  block(t.x,t.z,t.w,t.d)
  for(const s of sides){
    box(white,t.x+s*.71,.33,t.z,.085,.64,.099)
    box(white,t.x+s*.71,.036,t.z,.114,.072,.674)
  }
  b.finish()
  shade.finish()
  const lift=batch(group(root,'Bedroom desktop'),'Standing desk')
  for(const s of sides)lift.box(stone,t.x+s*.71,.749,t.z,.072,.682,.078)
  lift.box(white,t.x,1.082,t.z,t.w,.036,t.d)
  lift.box(ink,t.x+.6,1.043,1.1,.16,.042,.046)
  lift.box(0x91efd1,t.x+.6,1.043,1.125,.064,.012,.005)
  lift.box(stone,t.x,1.245,.54,.087,.287,.042)
  lift.box(white,t.x,1.475,.551,.75,.435,.032)
  for(let j=0;j<6;j++)lift.box([0x395d66,0x778b78,0xffba76,0xffa465,0xf58a60,0xbd6666][j],t.x,1.305+.068*j,.573,.72,.068,.009)
  lift.cyl(0xfff6bf,t.x+.147,1.522,.58,.068,.009,1,[Math.PI/2,0,0],12)
  lift.box(green,t.x,1.104,.88,.78,.008,.327)
  lift.box(white,t.x-.044,1.12,.88,.328,.024,.118)
  lift.ball(white,t.x+.239,1.124,.88,.043,.023,.063)
  lift.box(stone,t.x+.57,1.13,.54,.154,.06,.154)
  plant(lift,t.x-.58,1.10,.54,.65)
  lift.finish()
}

function bathroom(scene,block,fixtures){
  const root=group(scene,'Bathroom')
  const b=batch(root,'Bathroom fittings',fixtures),{box,cyl,ball}=b
  b.circuit('bath',.56)
  box(0xe8f0e7,7.333,1.425,6.475,.032,2.85,4.23)
  box(0xc5dcd6,6.185,1.4,4.373,2.33,2.8,.046)
  for(let i=0;i<9;i++)box(white,6.185,.315*i,4.402,2.33,.01,.01)
  for(let i=0;i<7;i++)box(white,5.05+i*.38,1.4,4.402,.011,2.8,.01)
  block(5.86,4.76,1.68,.82)
  box(white,5.86,.255,4.76,1.68,.51,.82)
  box(0x7c9fa4,5.86,.514,4.762,1.5,.016,.635)
  for(const x of [5.05,6.645])box(white,x,.534,4.767,.077,.051,.79)
  for(const y of [.541,2.153])box(stone,5.86,y,5.13,1.68,.041,.067)
  box(stone,5.087,1.52,4.751,.035,1.66,.035)
  box(stone,5.25,2.31,4.751,.34,.033,.033)
  cyl(ink,5.405,2.27,4.751,.112,.042)
  pane(root,'Bath glass',6.225,1.34,5.09,.845,1.57)
  const slider=group(root,'Tub slider')
  const sash=batch(slider,'Shower frame')
  for(const x of [5.068,5.899])sash.box(stone,x,1.34,5.137,.018,1.59,.027)
  sash.box(ink,5.173,1.26,5.19,.028,.385,.074)
  pane(slider,'Sliding glass',5.4835,1.34,5.137,.831,1.58)
  sash.finish()
  block(7.04,5.835,.62,1.33)
  box(wood,7.04,.438,5.835,.62,.866,1.33)
  for(const z of [5.52,6.15]){
    box(oak,6.723,.445,z,.03,.75,.604)
    box(brass,6.694,.705,z,.031,.026,.185)
  }
  box(white,7.04,.891,5.835,.669,.082,1.356)
  box(0x98afb7,7.018,.936,5.852,.358,.013,.542)
  box(stone,7.24,1.045,5.852,.033,.206,.038)
  box(stone,7.16,1.15,5.852,.191,.033,.04)
  box(ink,7.281,1.635,5.87,.065,1.16,1.28)
  box(white,6.976,1.645,5.199,.496,.99,.046)
  for(let j=0;j<3;j++){
    box(white,6.98,1.191+j*.3,5.25,.482,.023,.129)
    for(let i=0;i<3;i++)cyl([stone,0xd2a75b,green][i],6.85+i*.102,1.278+j*.3,5.252,.035,.158)
  }
  const z=layout.toiletZ
  block(6.965,z,.77,.48)
  box(white,7.184,.542,z,.207,.948,.469)
  cyl(white,6.882,.272,z,.163,.456,1.4)
  ball(white,6.873,.39,z,.348,.197,.269)
  cyl(white,6.843,.498,z,.232,.05,1,null,12)
  cyl(0x98abb1,6.843,.525,z,.148,.012)
  // Ceiling vent, pedal bin and the shared brush/plunger tray.
  box(white,6.81,2.846,z,.33,.008,.33)
  box(ink,6.81,2.84,z,.25,.005,.25)
  for(let i=-3;i<=3;i++)box(white,6.81,2.835,z+i*.034,.25,.008,.019)
  const bin=z-1.04
  block(7.145,bin,.30,.246)
  cyl(stone,7.157,.164,bin,.111,.30,1.08)
  cyl(ink,7.157,.32,bin,.121,.016)
  box(ink,7.032,.039,bin,.074,.028,.099)
  block(7.1675,z+.4715,.279,.279)
  box(white,7.1675,.029,z+.4715,.18,.03,.32,-Math.PI/4)
  for(const [x,d,h] of [[7.217,.422,.21],[7.118,.521,.095]]){
    cyl(h>.1?white:ink,x,.044+h/2,z+d,.073,h,h>.1?1:.55)
    cyl(h>.1?stone:wood,x,.326,z+d,.015,.536)
    cyl(ink,x,.595,z+d,.021,.045)
  }
  box(brass,7.262,.751,7.25,.174,.035,.287)
  cyl(white,7.152,.744,7.245,.076,.144,1,[Math.PI/2,0,0])
  box(brass,6.32,1.36,layout.bathBack-.082,.76,.029,.031)
  for(const s of sides)box(brass,6.32+s*.38,1.36,layout.bathBack-.049,.026,.026,.099)
  box(0x789da1,6.32,1.06,layout.bathBack-.084,.421,.638,.074)
  for(const y of [.805,.839])box(ivory,6.32,y,layout.bathBack-.123,.421,.015,.008)
  for(const v of [7.745,8.315]){
    block(5.32,v,.6,.57)
    box(green,5.32,.089,v,.6,.174,.558)
    box(0xdec4a2,5.32,.177,v,.528,.023,.482)
  }
  b.circuit('bath',.12)
  box(0xfff4c5,7.233,2.294,5.87,.119,.081,1.065)
  cyl(white,6.09,2.81,6.34,.228,.075)
  b.circuit()
  box(white,5.044,1.175,5.319,.046,.177,.124)
  box(ink,5.073,1.175,5.319,.03,.073,.042)
  b.finish()
}

function landing(scene,block,shell){
  const b=batch(scene,'Cat feeding station')
  block(2.61,8.48,.51,1.01)
  b.box(green,2.61,.008,8.48,.51,.016,1.01)
  b.box(white,2.507,.24,8.713,.208,.448,.275)
  b.box(ink,2.615,.194,8.713,.013,.139,.133)
  b.cyl(white,2.744,.062,8.713,.11,.082)
  b.cyl(wood,2.744,.106,8.713,.093,.011)
  b.cyl(white,2.61,.093,8.241,.189,.174)
  b.cyl(0x80d5dc,2.61,.181,8.241,.166,.009)
  b.cyl(green,2.61,.209,8.241,.044,.082,.7)
  b.finish()
  const {box,cyl}=shell
  box(0xb35c40,3.603,.008,9.351,1.25,.016,2.73)
  for(const s of sides){
    box(0xffca89,3.603+s*.54,.019,9.351,.028,.006,2.59)
    box(0xffca89,3.603,.019,9.351+s*1.271,1.107,.006,.028)
  }
  for(let j=0;j<5;j++)box(0xf8c78b,3.6,.019,8.46+j*.437,.212,.006,.212,Math.PI/4)
  box(wood,2.328,1.624,8.396,.048,.955,1.289)
  box(0xf2c487,2.358,1.624,8.396,.022,.868,1.212)
  cyl(0xffeed5,2.379,1.782,8.219,.193,.015,1,[0,0,Math.PI/2],14)
  for(let i=0;i<10;i++)box(green,2.385,1.269+.053*Math.sin(i*.64),7.856+i*.12,.019,.247,.12)
}
