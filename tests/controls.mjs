// End-to-end unattended campaigns, played with one input device at a time.
// No fixtures or save writes: begin at the unopened bell, then plant, shop,
// follow the route, perform, read the credits and earn a postgame reward.
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {chromium,firefox,webkit} from 'playwright'
import {F} from '../play/core.js'
import {chapters} from '../play/story.js'
import {gamePage} from './driver.mjs'
import {serve} from '../scripts/serve.mjs'
import {launch} from './engine.mjs'

const modes={
  mouse:{mode:'mouse',width:1366,height:768},
  phone:{mode:'touch',width:390,height:844},
  tablet:{mode:'touch',width:820,height:1180},
  keys:{mode:'keys',width:1280,height:800},
  pad:{mode:'pad',width:1440,height:900}
}
const tool=name=>'button[data-tool="'+name+'"]'
const selectors={pulse:'#dock '+tool('pulse'),plant:'#dock '+tool('plant'),care:'#dock '+tool('care')}
async function collect(g){
  if(await g.has('#visitor')){
    await g.go('#visitor')
    if(await g.has('#panel [data-go="greet"]:enabled'))await g.go('greet')
    else await g.back()
  }
  if(await g.has('#pearl'))await g.go('#pearl')
  if(await g.has('#chorus.ready')){
    await g.go('#chorus')
    if(await g.has('#panel[open]'))await g.back()
  }
}
async function discover(g,known){
  if(!await g.has('#shop.can'))return
  const order=[3,1,2,4,7,0,6,5]
  await g.go('#shop')
  for(let j=0;j<10;j++){
    const options=await g.page.locator('.branch.afford').evaluateAll(els=>els.map(btn=>({
      i:Number(btn.dataset.go.split(':')[1]),current:btn.getAttribute('aria-pressed')==='true'
    })))
    if(!options.length)break
    const cost=i=>known[i]*12+order.indexOf(i)
    const {i,current}=options.sort((a,b)=>cost(a.i)-cost(b.i))[0]
    if(!current)await g.go('pick:'+i)
    await g.go('buy:'+i)
    known[i]++
    await g.run(320)
  }
  await g.back()
}
async function plant(g,known,count,limit){
  for(let j=0;j<3&&count<limit&&await g.has('#dock [data-tool="plant"].can');j++){
    await g.go(selectors.plant)
    await g.go('choose')
    const type=count%(Math.min(known[2],5)+1)
    await g.go('species:'+type)
    await g.go('commit')
    await g.run(550)
    count++
  }
  return count
}
async function perform(g){
  await g.go('callinfo');await g.go('startcall');await g.run(720)
  const r=await g.save()
  assert(await g.has('#score'))
  const notes=r.s.slice(F.MELODY,F.MELODY+9)
  assert.equal(new Set(notes).size,3)
  if(g.mode==='mouse'||g.mode==='touch'){
    await g.pointer(g.position(r,notes[1]))
    assert.equal(await g.page.locator('#score .done').count(),0)
  }
  for(let i=0;i<9;i++){
    assert(await g.has('#score .now'),'Waiting for the next note at '+i)
    await g.pulse(g.position(r,notes[i]))
    if([1,4,8].includes(i)){
      assert.equal(await g.page.locator('#score strong').textContent(),'Listen for her answer')
      await g.run(i===8?4300:2750)
    }else await g.run(770)
  }
  assert.equal((await g.save()).s[F.DEPTH],7)
  await g.run(24000)
  assert.equal(await g.panel(),'A line left open')
  await g.go('credits')
  assert.equal(await g.panel(),'Whalelight Chorus')
  await g.go('dismiss')
}

export async function campaign(browser,base,device){
  const g=await gamePage(browser,base,modes[device])
  const progress=[]
  let bought=new Array(8).fill(0),count=1
  const show=(...msg)=>console.log('['+device+']',...msg)
  try{
    const center=g.xy(450,275)
    assert.equal((await g.save()).s[F.SIZE],0)
    await g.pulse(center);await g.run(1100)
    await g.pulse(center);await g.run(1700)
    await g.pulse(center);await g.run(6400)
    assert((await g.save()).s[F.SHOAL]>=1)
    await g.sustain(center,11050)
    await g.run(500)
    if(!await g.has('#shop.can'))await g.sustain(center,6800)
    await g.go('#shop');await g.go('pick:2');await g.go('buy:2')
    bought[2]++
    await g.run(550)
    const first=(await g.save()).s[F.CLOCK]/20
    assert(first>10 && first<45)
    await g.go('plantstudy:1');await g.go('commit');await g.run(550)
    assert.equal((await g.save()).s[F.SIZE],2)
    count=2
    show('Hatched and planted a sun fan. First purchase at '+first+'s.')
    let lastDepth=-1
    for(let j=0;j<170;j++){
      const r=await g.save(),s=r.s,depth=s[F.DEPTH]
      if(depth!==lastDepth){
        lastDepth=depth
        const metric=[chapters[depth].name,(s[F.CLOCK]/1200).toFixed(2)+'m',r.q('ranks')+' upgrades',s[F.SHOAL]+' swimming',s[F.SIZE]+' planted']
        progress.push(metric)
        show(...metric)
      }
      await g.none()
      if(await g.has('#task.ready')){
        await g.go('#chapter')
        await g.go('dive')
        await g.run(700)
        if(depth===7){
          assert((await g.save()).s[F.REPRISE]>0)
          show('Finished a variation and verified the reward.')
          assert.equal(progress.length,7)
          return progress
        }
        assert.equal(await g.panel(),chapters[depth+1].name)
        if(depth===5)await perform(g)
        else await g.go('dismiss')
        continue
      }
      await collect(g)
      await discover(g,bought)
      count=await plant(g,bought,count,r.q('beds'))
      const secs=depth===0?13.6:depth===1?20.4:depth===2?30.6:depth===3?40.8:depth===7?23.8:51
      if(g.mode==='keys')await g.page.keyboard.press('1')
      else await g.go(selectors.pulse)
      await g.sustain(center,Math.round(secs*1000))
      await g.run(550)
      if(j===1){
        await g.go(selectors.care)
        await g.pulse(center)
        assert(await g.has('#panel.page-care'))
        if(await g.has('#panel [data-go^="feed:"]:enabled'))await g.go('#panel [data-go^="feed:"]:enabled')
        await g.back()
      }
      if(j%20===19)show('Progress',depth,s[F.SONG],r.q('target'),[0,1,2,3].map(i=>r.q('goal',i)),s[F.BURSTS])
    }
    throw Error('Could not finish from '+JSON.stringify(progress.at(-1)))
  }catch(err){
    await mkdir('test-results',{recursive:true})
    await g.screenshot('test-results/'+browser.browserType().name()+'-'+device+'-error.png').catch(()=>{})
    console.error(device,'failure on',await g.page.locator('body').innerText().catch(()=>''),g.errors)
    throw err
  }finally{
    await g.close()
  }
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const names=process.argv.slice(2)
  const local=process.env.BASE?null:await serve()
  const base=process.env.BASE||local.base
  assert(base.endsWith('/whalelight-chorus/'))
  const name=process.env.ENGINE||'chromium'
  const engine={chromium,webkit,firefox,chrome:chromium}[name]
  const app=await launch(engine,name==='chrome'?{channel:'chrome'}:{})
  try{
    for(const device of names.length?names:Object.keys(modes)){
      assert(device in modes,'Unknown control method '+device)
      await campaign(app,base,device)
    }
  }finally{await app.close();local?.server.close()}
}
