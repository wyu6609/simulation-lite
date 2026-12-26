import './compat.js'
import * as T from 'three'
import {loading} from './loading.js'
import {introChoice} from './intro.js'
import {startupSetting,startupRecovery} from './startupRecovery.js'
import {watchContext} from './contextRecovery.js'
import {disposeRooms} from './disposeRooms.js'
import {freezeRoomTransforms} from './transformCache.js'
import {createClock} from './clock.js'
import {createFrameClock} from './frameClock.js'
import {qualityMenu,adaptiveScale,bufferSize} from './renderTiers.js'
import {createSkyline} from './skyline.js'
import {createEnvironment} from './environment.js'
import {createInterior} from './interior.js'
import {createStationFlow} from './catStation.js'
import {createPocket,createBedroomPocket} from './pocket.js'
import {createFixtures} from './fixtures.js'
import {layout} from './entryLayout.js'
import {createShoeCloset,createLaundryCloset} from './closets.js'
import {createRefrigerator} from './refrigerator.js'
import {createMirrors} from './mirrors.js'
import {createDeskLift} from './bedroomDesk.js'
import {createDesk} from './desk.js'
import {displays} from './displays.js'
import {createComputer,loadPortfolio} from './computer.js'
import {createCats} from './cats.js'
import {kitchenCompanion} from './companion.js'
import {createPlayerBody} from './player/body.js'
import {deskView} from './player/deskView.js'
import {createSound} from './sound.js'
import {setupControls} from './controls.js'
import {group} from './batch.js'

const view=document.querySelector('#view')

async function start(){
  loading.step('Starting the apartment',8)
  const sound=createSound()
  const setting=startupSetting(await introChoice(),window)
  const touch=matchMedia('(any-pointer: coarse)').matches
  const recovery=startupRecovery(setting,window)
  const quality=qualityMenu(setting,touch,recovery.recovered)
  // Report unavailable graphics even if the browser hasn't delivered a frame.
  let renderer
  try{
    renderer=new T.WebGLRenderer({canvas:view,antialias:false,alpha:false,powerPreference:'default'})
  }catch{
    recovery.finish()
    loading.error('WebGL 2 could not start. Enable hardware acceleration or open the portfolio above.')
    return
  }
  const camera=new T.PerspectiveCamera(58,1,.018,100)
  camera.rotation.order='YXZ'
  const scene=new T.Scene()
  scene.background=new T.Color(0xcedff0)
  const clock=createClock(), portfolio=loadPortfolio(touch)
  const sky=group(scene,'Hudson')
  const environment=createEnvironment(scene,true,clock,createSkyline(sky))
  const pocket=createPocket(), bedroomPocket=createBedroomPocket()
  sound.setListener(camera,pocket,bedroomPocket)
  const fixtures=createFixtures()
  const find=name=>scene.getObjectByName(name)
  const textures=await displays(clock)
  const desk=createDesk(scene,textures)
  textures.bindMain(desk.screen.material)
  await loading.stage('Furnishing the rooms',35)
  const obstacles=createInterior(scene,clock,pocket,fixtures,bedroomPocket)
  const stationFlow=createStationFlow(scene)
  const lift=createDeskLift(find('Bedroom desktop'))
  const refrigerator=createRefrigerator(scene)
  const closet=createShoeCloset(scene,layout.landingLeft,layout.closetZ)
  const laundry=createLaundryCloset(scene,layout.landingRight,layout.laundryZ)
  const kitchen=find('Kitchen')
  const blockers=[]
  scene.traverse(m=>{if(m.userData.solid)blockers.push(m)})
  await loading.stage('Meeting the cats',68)
  const pets=createCats(scene,Math.random,pocket,bedroomPocket)
  const companion=kitchenCompanion(scene)
  const player=createPlayerBody(scene)
  const mirrors=createMirrors(scene)
  const hemi=new T.HemisphereLight(0xfff6ed,0xeecfc1,2.45)
  const sun=new T.DirectionalLight(0xfff5e4,1.45)
  sun.position.set(-3,6,-5)
  scene.add(hemi,sun)
  const computer=createComputer(desk.screen,camera,view,sound,portfolio,player.phoneScreen)
  const game=setupControls({view,camera,desk,lift,pets,companion,computer,sound,blockers,
    tub:find('Tub slider'),cabinet:mirrors.cabinet,closet,laundry,refrigerator,fixtures,
    doors:[
      {pocket,panel:find('Bathroom door'),label:'bathroom door'},
      {pocket:bedroomPocket,panel:find('Bedroom door'),label:'bedroom door'},
    ],obstacles:[...obstacles,...desk.obstacles,...refrigerator.obstacles]})
  // Only the fixed apartment is frozen. Moving roots retain automatic
  // matrix updates, including every child of the articulated rigs.
  freezeRoomTransforms(scene,[desk.cushion,find('Bedroom desktop'),find('Tub slider'),
    find('Bathroom door'),find('Bedroom door'),mirrors.cabinet.door,...refrigerator.doors,
    ...pets.cats.map(cat=>cat.root),find('Player'),find('Companion')])
  const frames=createFrameClock(touch), scale=adaptiveScale()
  const overlay=document.querySelector('#showPerformance'), menu=document.querySelector('#manual')
  const compact=matchMedia('(max-width:1024px), (max-height:570px)')
  let stats,gpu,disposed=false,context
  async function showStats(){
    stats?.dispose()
    gpu?.dispose()
    stats=gpu=null
    if(!overlay.checked)return
    const {performancePanel,timer}=await import('./performance.js')
    if(disposed || context?.lost || !overlay.checked || stats)return
    stats=performancePanel(renderer,[scene],scale,frames,quality)
    gpu=timer(renderer.getContext())
  }
  overlay.checked=new URLSearchParams(location.search).get('debug')==='performance'
  overlay.addEventListener('change',showStats)
  await loading.stage('Opening the apartment',92)
  const wake=()=>frames.wake(performance.now())
  for(const event of ['pointerdown','pointermove','pointerup','keydown','keyup','wheel'])
    window.addEventListener(event,wake,{capture:true,passive:true})
  let width=0,height=0,density=0,time=0
  function sizeBuffer(){
    const [w,h]=bufferSize(width,height,density,touch,quality.tier,scale.quality)
    if(view.width!==w || view.height!==h)renderer.setSize(w,h,false)
    scene.userData.tier=quality.tier
    scene.userData.constrained=quality.tier===0 || scale.quality<.85
    const weather=find('Window weather')
    weather.userData.tier=quality.tier
    weather.userData.constrained=scene.userData.constrained
  }
  function resize(){
    const w=view.clientWidth,h=view.clientHeight
    if(!w || !h || width===w && height===h && density===devicePixelRatio)return
    width=w;height=h;density=devicePixelRatio
    game.resize(w/h,w,h)
    sizeBuffer()
    frames.reset()
    scale.reset()
  }
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(resize):null
  observer?.observe(view)
  window.addEventListener('resize',resize)
  quality.select.addEventListener('change',()=>{
    scale.restart()
    frames.reset()
    sizeBuffer()
  })

  // Cull whole groups before Three walks the individual animated meshes.
  // Use conservative boxes, including the chair swing and both door sweeps.
  const frustum=new T.Frustum(), matrix=new T.Matrix4(), lastView=new T.Matrix4()
  let cullingReady=false, windowVisible=true
  const bounds=(x,y,z,w,h,d)=>new T.Box3().setFromCenterAndSize(new T.Vector3(x,y,z),new T.Vector3(w,h,d))
  const windows=bounds(2.975,1.425,0,12.75,2.85,.12)
  // The lounge geometry is merged into one draw, with an empty aisle in
  // the middle. Test each side separately to skip both while facing out.
  const lounge=find('Lounge')
  const west=bounds(-2.96,1.45,2.61,1.4,3,5.35)
  const east=bounds(2.94,1.45,1.1,1.49,3,2.45)
  const pc=desk.glass.parent, portrait=desk.portrait.parent
  let clothing
  const areas=[
    [desk.root,bounds(.1,.845,1,2.55,1.74,2)],
    [pc,new T.Box3().setFromObject(pc)],
    [portrait,new T.Box3().setFromObject(portrait)],
    [desk.cushion.parent,bounds(.015,.63,1.455,.96,1.28,.96)],
    [find('Companion'),bounds(-.81,1.15,4.45,1.19,2.05,1.35)],
    [find('Bedroom'),bounds(6.425,1.43,2.12,5.96,2.86,4.35)],
    [find('Bathroom'),bounds(6.18,1.43,6.475,2.5,2.86,4.36)],
    [kitchen,bounds(.03,1.43,6.9,6.89,2.86,1.88)],
    [find('Island'),bounds(0,.71,5,2.9,1.55,1.96)],
    [find('Laundry closet'),bounds(5.15,1.43,9.4,1.28,2.86,1.5)],
    [find('Shoe closet'),bounds(2.18,1.43,10.12,1.05,2.86,1.94)],
    [refrigerator.root,bounds(-2.824,1.04,6.925,1.48,2.12,1.56)],
  ]
  // Include the real geometry in the authored motion envelopes, so props
  // added to a room cannot disappear at the edge of its original box.
  const actual=new T.Box3()
  for(const [node,box] of areas)box.union(actual.setFromObject(node))
  const roomColor=find('Apartment').material.color
  let lastDark
  function draw(now){
    if(document.hidden || disposed || context.lost)return
    const covered=computer.zoomed && compact.matches
    const reading=computer.zoomed || menu.open || (game.readingPhone && !game.interacting)
    const elapsed=frames.step(now,reading,covered,game.interacting,touch?20:30,true)
    if(elapsed===null)return
    if(covered){
      sound.update(game.state,environment(time,elapsed,true),now*.001,time)
      return
    }
    if(!reading && !frames.idle && scale.sample(elapsed,quality.automatic))sizeBuffer()
    const dt=Math.min(.085,elapsed)
    time+=dt
    stats?.begin()
    const ms=gpu?.start()
    game.update(dt)
    camera.updateMatrixWorld()
    const eye=camera.position
    const nearBath=eye.x>4.87 && eye.z>4.3
    matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    if(!cullingReady || !lastView.equals(matrix)){
      cullingReady=true
      lastView.copy(matrix)
      frustum.setFromProjectionMatrix(matrix)
      // Static mirrors no longer require an uncullable bathroom scene.
      for(const [node,box] of areas)node.visible=frustum.intersectsBox(box)
      lounge.visible=frustum.intersectsBox(west) || frustum.intersectsBox(east)
      windowVisible=frustum.intersectsBox(windows) && !nearBath
    }
    const outside=environment(time,dt,false,windowVisible)
    clock.update()
    const dark=outside.night+.42*outside.dusk
    if(dark!==lastDark){
      lastDark=dark
      roomColor.setRGB(1-.19*dark,1-.25*dark,1-.17*dark)
      sun.intensity=1.45-dark*.8
    }
    sound.update(game.state,outside,now*.001,time)
    desk.update(time,game.state.inspectingPC)
    kitchen.userData.update(time)
    stationFlow(time,eye)
    pets.update(time,dt,eye,true,false,frustum)
    companion(time,dt,false,eye)
    const avatar=player(camera,game.state,time,dt,scene,true)
    if(avatar.visible && !game.state.walking && !game.state.transition){
      clothing??=deskView(avatar)
      avatar.updateMatrixWorld()
      clothing.apply(camera)
    }
    renderer.render(scene,camera)
    clothing?.restore()
    computer.project(width,height,touch && quality.tier<=1)
    stats?.end(now,gpu?.stop()??ms)
  }
  function resume(repeated=false){
    if(disposed || context?.lost)return
    frames.reset()
    scale.reset()
    cullingReady=false
    if(repeated && quality.automatic)scale.restart(.7)
    resize()
    sizeBuffer()
    renderer.setAnimationLoop(document.hidden?null:draw)
  }
  context=watchContext(renderer,{scene,loading,
    pause(){
      renderer.setAnimationLoop(null)
      stats?.dispose()
      gpu?.dispose()
      stats=gpu=null
    },
    resume(repeated){
      resume(repeated)
      if(overlay.checked)showStats()
    },
  })
  document.addEventListener('visibilitychange',()=>resume())
  window.addEventListener('pageshow',e=>{if(e.persisted)resume()})
  if(overlay.checked)await showStats()
  resize()
  draw(performance.now())
  if(!context.lost){
    recovery.finish()
    loading.finish()
    if(!document.hidden)renderer.setAnimationLoop(draw)
  }
  document.querySelector('#controls').hidden=false
  window.addEventListener('pagehide',e=>{
    renderer.setAnimationLoop(null)
    if(e.persisted || disposed)return
    disposed=true
    observer?.disconnect()
    window.removeEventListener('resize',resize)
    stats?.dispose()
    gpu?.dispose()
    context.dispose()
    mirrors.dispose()
    disposeRooms(scene)
    renderer.dispose()
  })
}

if(window.WebGL2RenderingContext)start().catch(error=>{
  console.error(error)
  loading.startupFailed()
})
