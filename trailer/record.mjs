// Capture real, unmodified screens from the Pages build. Chromium renders
// the complete document (including DOM controls) at double resolution.
// Supply steady 30 fps animation timestamps even on a slow recording host.
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {chromium} from 'playwright'
import {serve} from '../scripts/serve.mjs'
import {gamePage} from '../tests/driver.mjs'
import {staging} from './staging.mjs'
import {F} from '../play/core.js'

const args=process.argv.slice(2)
const quick=args.includes('--look'),stills=args.includes('--stills')
const folder=resolve(process.env.REEL||'test-results/film')
const fps=30
const step=1000/fps
const hover=async(g,p)=>g.page.mouse.move(p.x,p.y)
const center=g=>g.xy(450,275)
const up=async g=>g.page.mouse.move(g.width*.5,24)
const swim=async(g,r,n)=>g.pulse(g.position(r,n))
const number={numbers:true}
const prelude={numbers:true,help:true,captions:true}

// The recordist observes only calls to the sound mixer. WAV playback stays
// muted during capture. Log the same instrument, pitch, pan and volume
// the live mixer would have requested, at the timestamp of each action.
async function recordNotes(g){
  await g.page.evaluate(async()=>{
    const {Sound}=await import('./sound.js')
    const cue=new Sound({effects:100})
    cue.ctx={currentTime:0}
    const endings=[]
    window.take=[]
    const base=performance.now()/1000
    cue.sample=async(file,_,settings)=>{
      const {onend,guard,...params}=settings
      const t=cue.ctx.currentTime
      if(onend)endings.push({time:t+params.duration+.01,fn:onend})
      window.take.push({file,t,...params})
      return true
    }
    for(const method of ['fx','note','answer']){
      const play=Sound.prototype[method]
      Sound.prototype[method]=function(...args){
        if(this!==cue){
          cue.ctx.currentTime=performance.now()/1000-base
          for(let i=endings.length-1;i>=0;i--){
            if(endings[i].time<=cue.ctx.currentTime)endings.splice(i,1)[0].fn()
          }
          play.apply(cue,args)
        }
        return play.apply(this,args)
      }
    }
  })
}

async function call(g,r,steps=0){
  await g.go('#task')
  await g.go('startcall')
  await g.run(600,40)
  const live=await g.save()
  const phrase=Array.from(live.s.slice(F.MELODY,F.MELODY+9))
  assert.equal(new Set(phrase).size,3)
  g.phrase=phrase
  for(let i=0;i<steps;i++){
    await swim(g,r,phrase[i])
    await g.run([1,4].includes(i)?2620:760,48)
  }
  await up(g)
}
const scenes={
  press:{state:'bright',count:210,before:1420,marks:[3,23,56,91,117,145,191,209],
    action:async(g,r,i)=>{
      if(i===5)await g.go('#chorus')
      if([14,65,116,167].includes(i))await swim(g,r,[0,9,4,5][(i-14)/51])
      if([22,72,123,174].includes(i))await up(g)
    }},
  shoal:{state:'shoal',count:193,before:450,marks:[5,26,45,81,108,133,156,189],
    init:async g=>g.go('#hide-hud')},
  vault:{state:'vault',count:160,before:590,marks:[0,21,33,56,86,110,136],
    action:async(g,r,i)=>{
      if(i===10||i===61||i===112)await swim(g,r,i===10?5:i===61?1:2)
      if(i===23)await g.go('#chorus')
      if(i===65||i===119)await up(g)
    }},
  shadow:{state:'new',count:190,before:1650,marks:[0,30,60,90,120,150,180],
    init:async g=>g.go('#hide-hud')},
  first:{state:'new',count:350,before:7317,marks:[1,43,73,98,149,184,200,231,244,256,280,316,347],
    prefs:{...number,help:true},
    action:async(g,r,i)=>{
      if([74,161,212,263,314].includes(i))await g.pulse(center(g))
    }},
  hatch:{state:'new',count:230,before:500,prefs:prelude,marks:[0,32,45,81,122,129,150,180,220],
    action:async(g,r,i)=>{
      if([7,47,98,149,200].includes(i))await g.pulse(center(g))
    }},
  shop:{state:'shop',count:115,before:16200,prefs:number,marks:[2,17,39,53,69,86,107],
    init:async g=>{await g.go('#shop');await g.go('pick:2')},
    action:async(g,r,i)=>{if(i===43)await g.go('buy:2')}},
  fan:{state:'fan',count:137,before:16100,prefs:number,marks:[0,18,35,48,62,81,95,121],
    action:async(g,r,i)=>{
      if(i===8)await hover(g,g.position(r,0))
      if(i===27||i===78)await swim(g,r,0)
      if(i===34||i===84)await up(g)
    }},
  split:{state:'split',count:132,before:16100,prefs:number,marks:[0,13,24,34,45,61,77,92,122],
    action:async(g,r,i)=>{
      if(i===4)await hover(g,g.position(r,0))
      if(i===25||i===76)await swim(g,r,0)
      if(i===32||i===80)await up(g)
    }},
  splitter:{state:'splitter',count:128,before:800,prefs:number,marks:[0,17,24,42,71,86,115],
    action:async(g,r,i)=>{
      if(i===9||i===60)await swim(g,r,0)
      if(i===20||i===78)await up(g)
    }},
  preview:{state:'splitter',count:64,before:1670,prefs:prelude,marks:[0,15,30,60],
    init:async g=>{await g.go('#dock [data-tool=plant]')}},
  move:{state:'move',count:155,before:2640,marks:[1,19,35,48,56,66,78,98,115,130,150],
    action:async(g,r,i)=>{
      const from=g.position(r,9),to=g.xy(337,338)
      if(i===4)await hover(g,from)
      if(i===19)await g.page.mouse.down()
      if(i>=20&&i<=59){
        const v=(i-19)/40,t=v*v*(3-2*v)
        await hover(g,{x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t+56*Math.sin(Math.PI*t)})
      }
      if(i===64)await g.page.mouse.up()
      if(i===79){
        const state=await g.save()
        assert(Math.abs(state.coral(9).x-337)<3)
      }
      if(i===75||i===126)await g.pulse(to)
      if(i===82||i===133)await up(g)
    }},
  tape:{state:'dive2',count:172,before:550,marks:[0,12,33,53,80,115,140,164],
    init:async g=>{await g.go('#chapter')},
    action:async(g,r,i)=>{
      if(i===35)await g.go('dive')
      if(i===151)await g.go('dismiss')
    }},
  log:{state:'stage3',count:124,before:370,marks:[7,30,42,59,77,85,111],
    init:async g=>{await g.go('#journal')},
    action:async(g,r,i)=>{if(i===39)await g.go('logtab:1')}},
  craft:{state:'craft',count:91,before:440,marks:[0,24,38,60,86],
    init:async(g,r)=>{await g.go('#dock [data-tool=care]');await swim(g,r,0);await g.go('graft')},
    action:async(g,r,i)=>{if(i===48)await g.go('species:4')}},
  call:{state:'call',count:214,before:200,marks:[1,26,54,92,127,142,176,194,213],
    init:async(g,r)=>call(g,r,2),
    action:async(g,r,i)=>{
      if([22,52,82,158,180,202].includes(i))await swim(g,r,g.phrase[[22,52,82,158,180,202].indexOf(i)+2])
    }},
  answer:{state:'call',count:478,before:200,marks:[0,15,38,71,92,110,130,155,201,234,261,288,316,332,349,367,394,426,457],
    init:async(g,r)=>call(g,r,5),
    action:async(g,r,i)=>{if([12,38,65,96].includes(i))await swim(g,r,g.phrase[[12,38,65,96].indexOf(i)+5])}},
  title:{state:'bright',count:210,before:4000,marks:[1,36,98,145,176,204],
    init:async g=>{await g.go('#chorus');await g.go('#hide-hud')}}
}

async function record(browser,base,label) {
  const recipe=scenes[label]
  assert(recipe,'Unlisted shot '+label)
  const {state,before,init,action,marks,count,prefs={}}=recipe
  const r=staging(state)
  const dir=folder+'/'+(quick?'look/':stills?'stills/':'raw/')+label
  await mkdir(dir,{recursive:true})
  const options={width:1280,height:720,deviceScaleFactor:quick?1:2,reef:r,reducedMotion:'no-preference',
     prefs:{quality:2,mute:true,still:false,dim:false,numbers:false,help:false,captions:false,...prefs}}
  const g=await gamePage(browser,base,options)
  const start=Date.now()
  try{
    await g.run(before,quick?61:50)
    await init?.(g,r)
    await g.page.evaluate(()=>document.fonts.ready.then(()=>true))
    await recordNotes(g)
    for(let i=0;i<count;i++){
      await action?.(g,r,i)
      await g.run(step)
      if((quick||stills)&&!marks.includes(i))continue
      const path=dir+'/'+('0000'+i).slice(-4)
      if(quick||stills)await g.screenshot(path+'.png')
      else await g.page.screenshot({path:path+'.jpg',type:'jpeg',quality:97})
      if(i>0&&i%90===0)console.log(label,i,'/',count,Math.round((Date.now()-start)/1000)+' s')
    }
    g.healthy()
    const take=await g.page.evaluate(()=>window.take)
    await writeFile(dir+'/cues.json',JSON.stringify(take,null,2)+'\n')
    console.log('Filmed',label,count,'frames,',take.length,'sound cues in',Math.round((Date.now()-start)/1000)+' s')
  }catch(e){
    await g.screenshot(dir+'/error.png')
    throw e
  }finally{
    await g.close()
  }
}

const {server,base}=await serve()
const browser=await chromium.launch()
const labels=args.filter(a=>!a.startsWith('--'))
try {
  for(const label of (labels.length?labels:Object.keys(scenes)))await record(browser,base,label)
}finally{
  await browser.close()
  server.close()
}
