export const levels=['ultra-low','low','medium','high']

// Absolute pixel ceilings apply to the 3D drawing buffer only. The HUD and
// embedded websites keep native resolution, even on a high-DPR handset.
const phone=[126000,188000,300000,520000]
const desktop=[360000,650000,1100000,1800000]
export function bufferSize(width,height,dpr,touch,tier,quality=1){
  const pixels=(touch?phone:desktop)[tier]
  const scale=Math.min(dpr,touch?1.25:1.5,Math.sqrt(pixels/(width*height)))*quality
  return [Math.max(1,Math.floor(width*scale)),Math.max(1,Math.floor(height*scale))]
}

export function adaptiveScale(){
  let scale=1, i=0, fast=0, p95=0
  const samples=new Float32Array(32)
  function reset(){i=fast=p95=0}
  return {
    reset, restart(value=1){reset();scale=value},
    get quality(){return scale}, get p95(){return p95},
    sample(dt,auto){
      if(dt<=0 || dt>.25)return false
      samples[i++]=dt*1000
      if(i<samples.length)return false
      i=0
      samples.sort()
      p95=samples[30]
      if(!auto)return false
      // Drop quickly under sustained load, then require several good
      // windows before spending any more pixels. Ignore isolated stalls.
      fast=samples[26]<21?fast+1:0
      const change=samples[16]>38 || samples[26]>47 ? -2 : fast>=4 ? 1 : 0
      const next=Math.min(20,Math.max(14,Math.round(scale*20)+change))/20
      if(next===scale)return false
      scale=next
      fast=0
      return true
    },
  }
}

export function qualityMenu(setting,touch,recovered){
  const select=document.querySelector('#quality'), safe=document.querySelector('#safeMode')
  const hint=document.querySelector('#qualityHint')
  // Browsers often round memory into broad buckets. Treat a reported 4 GB
  // as constrained so an entry-level eight-core handset starts in tier 0.
  const constrained=touch && (navigator.deviceMemory<=4 || (navigator.hardwareConcurrency||4)<=4)
  const recommended=touch?(constrained||recovered?0:1):3
  let tier, previous
  try{previous=localStorage.getItem('simulation-lite:beforeSafe')}catch{}
  if(!levels.includes(previous)||previous===levels[0])previous='auto'
  select.value=setting
  function refresh(){
    tier=select.value==='auto'?recommended:levels.indexOf(select.value)
    safe.checked=select.value===levels[0]
    if(!safe.checked)previous=select.value
    hint.textContent=select.value==='auto'?'Auto · '+select.options[tier+1].textContent:select.selectedOptions[0].dataset.hint
  }
  refresh()
  select.addEventListener('change',()=>{
    refresh()
    try{
      localStorage.setItem('simulation-lite:graphics',select.value)
      localStorage.setItem('simulation-lite:beforeSafe',previous)
    }catch{}
  })
  safe.addEventListener('change',()=>{
    select.value=safe.checked?levels[0]:previous
    select.dispatchEvent(new Event('change',{bubbles:true}))
  })
  return {select,get tier(){return tier},get value(){return levels[tier]},get automatic(){return select.value==='auto'}}
}
