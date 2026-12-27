// The same checks can be pointed at the public project after publication.
// Only local browser profiles and their local storage are touched.
import assert from 'node:assert/strict'
import {mkdir,readdir} from 'node:fs/promises'
import {chromium,webkit,firefox} from 'playwright'
import {serve} from '../scripts/serve.mjs'
import {launch} from './engine.mjs'
import {at,placeSave} from './fixtures.mjs'

const types={chromium,webkit,firefox,chrome:chromium}
const args=process.argv.slice(2)
const chosen=args.filter(v=>v in types)
const sub=args.filter(v=>!(v in types))
const local=process.env.BASE?null:await serve()
const base=process.env.BASE||local.base
if(!base.endsWith('/whalelight-chorus/'))throw Error('Use the full project base URL, including the final slash.')
const mobile=[[320,568],[360,640],[375,667],[390,844],[430,932],[568,320],[640,360],[667,375],[844,390],[896,414],[768,1024],[820,1180]]
const desktop=[[1024,768],[1280,720],[1366,768],[1440,900],[1536,864],[1920,1080],[2560,1080]]
const jobs=[]
function check(label,fn,options={}){
  if(!sub.length||sub.includes(label))jobs.push({label,fn,options})
}

function fit(){
  const o=document.querySelector('dialog[open]')
  const root=o||document.body
  const issues=[]
  if(root.scrollWidth>root.clientWidth+2)issues.push('Overflow '+root.clientWidth+'/'+root.scrollWidth)
  for(const el of root.querySelectorAll('a,button,h1,h2,h3,video,img,canvas,nav')){
    if(el.closest('.skip,dialog:not([open])'))continue
    const box=el.getBoundingClientRect()
    if(!box.width||!box.height)continue
    const id=el.id||el.getAttribute('aria-label')||el.textContent.slice(0,18)||el.tagName
    if(box.x<-3||box.right>innerWidth+3)issues.push(id+' left '+Math.round(box.x)+' right '+Math.round(box.right))
    if(el.matches('#watch,#intro .go,#ping')&&(box.bottom>innerHeight+1||box.y<0))issues.push(id+' below fold at '+box.bottom)
    if(el.matches('a,button')&&el.closest('header')&&!o){
      const hit=document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)
      if(!el.contains(hit))issues.push(id+' covered by '+(hit?.id||hit?.tagName))
    }
    if(o&&(box.bottom>innerHeight+2||box.y<0))issues.push(id+' outside dialog at '+Math.round(box.bottom))
  }
  if(o&&o.scrollHeight>o.clientHeight+2)issues.push('Dialog must scroll by '+(o.scrollHeight-o.clientHeight))
  return issues
}
for(const [form,sizes] of [['phone',mobile],['desktop',desktop]]){
  check(form,async p=>{
    const issues=[]
    await p.goto(base)
    await p.evaluate(()=>document.fonts.ready.then(()=>true))
    for(const [width,height] of sizes){
      await p.setViewportSize({width,height})
      await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true)))))
      const record=async tag=>{
        const faults=await p.evaluate(fit)
        issues.push(...faults.map(f=>width+'×'+height+' '+tag+' '+f))
      }
      await record('landing')
      for(const selector of ['#gallery','#trailer']){
        await p.evaluate(s=>document.querySelector(s).showModal(),selector)
        await record(selector)
        await p.evaluate(s=>document.querySelector(s).close(),selector)
      }
    }
    assert.deepEqual(issues,[])
  },{touch:form==='phone'})
}
check('gallery',async p=>{
  await p.goto(base)
  const click=sel=>p.locator(sel).click()
  const large=p.locator('#full')
  await click('#enlarge')
  assert(await p.locator('#gallery').isVisible())
  const seen=new Set()
  for(let j=0;j<7;j++){
    const file=await large.getAttribute('src')
    const info=await large.evaluate(async img=>{await img.decode();return [img.naturalWidth,img.naturalHeight,img.alt]})
    assert(info[0]===1920&&info[1]===1080&&info[2].length>28)
    seen.add(file)
    await p.keyboard.press('ArrowRight')
  }
  assert.equal(seen.size,7)
  assert.match(await large.getAttribute('src'),/01-dulse/)
  await click('#gallery [data-turn="-1"]')
  assert.match(await large.getAttribute('src'),/07-harbour/)
  await p.keyboard.press('Escape')
  await p.waitForFunction(()=>document.activeElement.id==='enlarge')
  await click('#steps button:nth-child(3)')
  assert.match(await p.locator('#shot').getAttribute('src'),/03-current/)
  await click('[data-mode="2"]')
  assert.match(await p.locator('#method').textContent(),/LB and RB/)
  await click('[data-mode="1"]')
  assert.match(await p.locator('#method').textContent(),/Space or Enter/)
})
check('secrets',async p=>{
  await p.goto(base)
  const click=sel=>p.locator(sel).tap()
  await click('#nav-toggle')
  assert(await p.locator('#links').isVisible())
  await click('#nav-toggle')
  assert(!await p.locator('#links').isVisible())
  await click('#sound')
  assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'true')
  await click('#ping')
  await click('#ping')
  await click('#ping')
  await p.locator('#ping.found').waitFor({state:'visible'})
  assert.match(await p.locator('#ping-text').textContent(),/answered/)
  await click('#listen')
  await p.waitForFunction(()=>document.querySelector('#dispatch').currentTime>.2)
  await click('#listen')
  assert(await p.locator('#dispatch').evaluate(f=>f.paused))
  await click('#tap-cup')
  await click('#tap-cup')
  await p.waitForFunction(()=>document.querySelector('#cup-clue').textContent.includes('came back'))
},{touch:true,width:390,height:844})
check('resume',async p=>{
  await placeSave(p,at('stage3'),{mute:true})
  await p.goto(base)
  assert.equal(await p.locator('#intro .go span').textContent(),'Continue')
  assert(await p.locator('#restart').isVisible())
  await p.locator('#intro .go').tap()
  await p.locator('#water').waitFor()
  assert.match(await p.locator('#where').textContent(),/Listening Well/)
  await p.goto(base)
  await p.locator('#restart').tap()
  await p.locator('dialog[open] [data-go=confirmreset]').waitFor()
  await p.locator('dialog[open] [data-go=close]').tap()
  assert.match(await p.locator('#where').textContent(),/Listening Well/)
},{touch:true,width:375,height:667})
check('pad',async p=>{
  await p.addInitScript(()=>{
    const pad={index:0,id:'Site test',connected:true,mapping:'standard',axes:[0,0,0,0],
      buttons:Array.from({length:17},()=>({pressed:false,value:0,touched:false}))}
    Object.defineProperty(navigator,'getGamepads',{value:()=>pad.connected?[pad]:[null]})
    const frame=()=>new Promise(ok=>requestAnimationFrame(ok))
    window.pressPad=async n=>{
      pad.buttons[n].pressed=true;await frame();await frame()
      pad.buttons[n].pressed=false;await frame();await frame()
    }
  })
  await p.goto(base)
  const pad=n=>p.evaluate(n=>window.pressPad(n),n)
  await p.waitForFunction(()=>document.activeElement.matches('#intro .go'))
  await pad(5);assert.equal(await p.evaluate(()=>document.activeElement.id),'watch')
  await pad(0);await p.locator('#trailer[open]').waitFor()
  await pad(1);await p.locator('#trailer[open]').waitFor({state:'hidden'})
  await pad(4)
  assert(await p.evaluate(()=>document.activeElement.matches('#intro .go')))
  await p.evaluate(()=>{navigator.getGamepads()[0].buttons[0].pressed=true})
  await p.locator('#water').waitFor()
  assert.equal(p.url(),base+'play/')
})


for(const size of ['small-video','large-video']){
  check(size,async(p,engine)=>{
    const tap=sel=>p.locator(sel)[size==='large-video'?'click':'tap']()
    await p.goto(base)
    await tap('#watch')
    const film=p.locator('#film')
    await p.waitForFunction(()=>{
      const f=document.querySelector('#film')
      return f.videoWidth===1280&&f.currentTime>.28&&!f.paused&&f.textTracks[0]?.mode==='showing'&&f.textTracks[0]?.cues?.length===20
    })
    assert(Math.abs(await film.evaluate(f=>f.duration)-56.5)<.08)
    await film.evaluate(f=>{f.pause();f.currentTime=18.45})
    await p.waitForFunction(()=>document.querySelector('#film').textTracks[0]?.activeCues?.[0]?.text.includes('fan'))
    await tap('#cc')
    assert.equal(await film.evaluate(f=>f.textTracks[0].mode),'disabled')
    await tap('#quality')
    await p.waitForFunction(()=>{
      const f=document.querySelector('#film')
      return f.videoWidth===1920&&Math.abs(f.currentTime-18.45)<.2&&f.readyState>1
    })
    assert.equal(await film.evaluate(f=>f.textTracks[0].mode),'disabled')
    await tap('#cc')
    await film.evaluate(f=>{f.currentTime=45})
    await p.waitForFunction(()=>document.querySelector('#film').textTracks[0]?.activeCues?.[0]?.text.includes('home'))
    await film.evaluate(f=>f.play())
    await p.waitForFunction(()=>document.querySelector('#film').currentTime>45.25)
    await tap('#quality')
    await p.waitForFunction(()=>{
      const f=document.querySelector('#film')
      return f.videoWidth===1280&&f.currentTime>45.25&&f.readyState>1&&!f.paused
    })
    await film.evaluate(f=>{f.currentTime=55.98})
    await p.waitForFunction(()=>document.querySelector('#film').ended)
    assert(!await film.evaluate(f=>f.error))
    await tap('#trailer [data-close]')
    await p.waitForFunction(()=>!document.querySelector('#trailer').open)
  },size==='large-video'?{width:1366,height:768}:{touch:true,width:390,height:844})
}

// Check each recording with the actual browser decoder used by the reef.
if(sub.includes('audio-files'))check('audio-files',async p=>{
  const assets=[]
  for(const dir of ['music','fx','voices']){
    const folder='assets/'+dir+'/'
    for(const name of await readdir(new URL('../'+folder,import.meta.url))){
      if(name.endsWith('.mp3'))assets.push(folder+name)
    }
  }
  assert.equal(assets.length,24)
  await p.goto(base)
  await p.locator('#sound').click()
  const results=await p.evaluate(async assets=>{
    const ctx=new AudioContext()
    const summary=[]
    try{
      for(const path of assets){
        const response=await fetch(path)
        if(!response.ok)throw Error(path+' HTTP '+response.status)
        const audio=await ctx.decodeAudioData(await response.arrayBuffer())
        let peak=0
        const channel=audio.getChannelData(0)
        for(let i=0;i<channel.length;i+=16)peak=Math.max(peak,Math.abs(channel[i]))
        summary.push({path,duration:audio.duration,peak})
      }
    }finally{await ctx.close()}
    return summary
  },assets)
  for(const {path,duration,peak} of results){
    assert(duration>.1&&duration<105,path)
    assert(peak>.001,path+' decodes to silence')
  }
})

if(sub.includes('press'))check('press',async p=>{
  await p.goto(base)
  const clip=await p.evaluate(async()=>{
    const video=document.createElement('video')
    video.src='press/gameplay.mp4'
    video.muted=true
    video.playsInline=true
    const end=new Promise((ok,no)=>{
      video.onended=ok
      video.onerror=()=>no(Error(video.error?.message||'Could not play the press reel'))
      setTimeout(()=>no(Error('Playback stalled')),40000)
    })
    document.body.prepend(video)
    await video.play()
    await end
    return [video.videoWidth,video.videoHeight,video.played.end(0)]
  })
  assert.deepEqual(clip.slice(0,2),[1920,1080])
  assert(Math.abs(clip[2]-7)<.04)
})

// Opt in to a wall-clock pass through either full film. For the HD check
// enter through the direct link and switch quality in the real player.
for(const version of ['full-video','full-hd'])if(sub.includes(version))check(version,async p=>{
  const hd=version==='full-hd'
  await p.goto(base+(hd?'#trailer':''))
  const film=p.locator('#film')
  if(hd){
    await p.locator('#trailer[open]').waitFor()
    await film.evaluate(v=>v.pause())
    await p.locator('#quality').click()
    await p.waitForFunction(()=>{
      const v=document.querySelector('#film')
      return v.videoWidth===1920&&v.readyState>=2&&v.textTracks[0].cues?.length===20
    })
    await film.evaluate(v=>{v.currentTime=0})
  }
  await p.evaluate(()=>{
    const video=document.querySelector('#film')
    const track=video.textTracks[0]
    const lines=new Set()
    const seconds=new Set()
    const mark=()=>{
      for(const cue of track.activeCues||[])lines.add(cue.startTime)
    }
    mark()
    track.addEventListener('cuechange',mark)
    video.addEventListener('timeupdate',()=>seconds.add(Math.floor(video.currentTime)))
    window.playbackReport=()=>({
      cues:lines.size,seconds:seconds.size,watched:video.played.length===1?video.played.end(0)-video.played.start(0):0,
      frames:video.getVideoPlaybackQuality?.().totalVideoFrames,
      dropped:video.getVideoPlaybackQuality?.().droppedVideoFrames,
      error:video.error?.message||null
    })
  })
  if(hd)await film.evaluate(v=>v.play())
  else await p.getByRole('link',{name:'Watch trailer'}).click()
  await p.waitForFunction(()=>document.querySelector('#film').ended,null,{timeout:110000})
  assert.equal(await film.evaluate(v=>v.videoHeight),hd?1080:720)
  const report=await p.evaluate(()=>window.playbackReport())
  console.log('Playback',report)
  assert.equal(report.error,null)
  assert.equal(report.cues,20)
  assert(report.watched>56.35&&report.seconds>=55)
  await p.locator('#trailer [data-close]').click()
})

if(!jobs.length)throw Error('No matching site checks: '+sub.join(', '))
let failed=false
try{
  for(const name of chosen.length?chosen:['chromium','firefox','webkit']){
    const browser=await launch(types[name],name==='chrome'?{channel:'chrome'}:{})
    try {
      for(const {label,fn,options} of jobs){
        const {touch=false,width=1280,height=800}=options
        const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:name!=='firefox'&&touch,
          reducedMotion:'reduce',locale:'en-US'})
        const p=await ctx.newPage(),errors=[]
        const slow=local?13000:39000
        p.setDefaultTimeout(slow)
        p.on('pageerror',error=>errors.push(error.message))
        p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
        try{
          await fn(p,name)
          assert.deepEqual(errors,[])
          console.log('ok',name,label)
        }catch(error){
          failed=true
          console.error('FAIL',name,label,error.stack||error,errors)
          await mkdir('test-results',{recursive:true})
          await p.screenshot({path:'test-results/site-'+name+'-'+label+'.png'}).catch(()=>{})
          if(label.includes('video'))console.log(await p.evaluate(()=>{
            const f=document.querySelector('video')
            return [f?.currentSrc,f?.currentTime,f?.readyState,f?.paused,f?.error?.message,f?.textTracks[0]?.mode,f?.textTracks[0]?.cues?.length]
          }))
        }finally{await ctx.close()}
      }
    }finally{await browser.close()}
  }
}finally{local?.server.close()}
if(failed)process.exitCode=1
