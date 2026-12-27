// End-to-end smoke, storage, input, accessibility and audio checks. Use
// "npm run browser -- webkit audio-touch" to run one engine and optional subset.
import assert from 'node:assert/strict'
import {readFile,mkdir} from 'node:fs/promises'
import {chromium,webkit,firefox} from 'playwright'
import {at} from './fixtures.mjs'
import {mod} from './voyage.mjs'
import {gamePage} from './driver.mjs'
import {F} from '../play/core.js'
import {SAVE,BACK,LIFE,PREF,pack,unpack} from '../play/save.js'
import {serve} from '../scripts/serve.mjs'
import {launch} from './engine.mjs'

const engines={chromium,webkit,firefox}
const filters=process.argv.slice(2)
const platform=filters.filter(f=>f in engines)
const chosen=filters.filter(f=>!(f in engines))
const suites=[]
function run(name,options,test){suites.push({name,options,test})}
const onTool=name=>'#dock [data-tool="'+name+'"]'
const move=onTool('move'),plant=onTool('plant'),care=onTool('care')
const stored=(pg,key=SAVE)=>pg.evaluate(k=>localStorage.getItem(k),key)
const coords=({x,y})=>[x,y]
const field=(p)=>p.locator('#game').getAttribute('data-tool')
const type=(p)=>p.locator('#panel').getAttribute('class')
const waitPage=(p,selector)=>p.locator(selector).first().waitFor({state:'visible',timeout:6000})
const click=async(g,...commands)=>{for(const cmd of commands)await g.go(cmd)}

function clipping() {
  const panel=document.querySelector('#panel[open]')
  const root=panel||document.querySelector('#game')
  const problems=[]
  for(const el of root.querySelectorAll('button,a,input')){
    const b=el.getBoundingClientRect(),name=el.id||el.dataset.go||el.dataset.tool||el.textContent.slice(0,16)
    if(!b.width||!b.height)continue
    if(b.left<-.8||b.right>innerWidth+.8)problems.push(name+' horizontal '+Math.round(b.left)+'/'+Math.round(b.right))
    if(el.matches('.branch')){
      for(const part of el.querySelectorAll(':scope > .ico,:scope > span:not([hidden]),.money')){
        const box=part.getBoundingClientRect()
        if(box.left<b.left||box.right>b.right)problems.push(name+' icon or price spills outside the button')
      }
    }
    if(panel&&el.closest('.scroll'))continue
    if(b.top<-.8||b.bottom>innerHeight+.8)problems.push(name+' vertical '+Math.round(b.top)+'/'+Math.round(b.bottom))
    if(el.disabled)continue
    const target=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)
    if(!el.contains(target))problems.push(name+' blocked by '+(target?.closest('button')?.id||target?.className||target?.tagName))
  }
  const scroll=panel?.querySelector('.scroll')
  if(scroll&&scroll.scrollWidth>scroll.clientWidth+1)problems.push('Panel overflow by '+(scroll.scrollWidth-scroll.clientWidth))
  if(scroll&&scroll.clientHeight<65)problems.push('Panel too short '+scroll.clientHeight)
  return problems
}
const mobile=[[320,490],[390,510],[320,568],[360,640],[375,667],[390,844],[430,932],[640,360],[568,320],[667,375],[844,390],[896,414],[768,1024],[820,1180]]
const desktop=[[1024,768],[1280,720],[1366,768],[1920,1080],[2560,1080]]
for(const [group,list] of [['mobile',mobile],['desktop',desktop]]){
  run(group,{reef:'stage5',mode:group==='mobile'?'touch':'mouse'},async g=>{
    const issues=[]
    const check=async label=>{
      const problems=await g.page.evaluate(clipping)
      if(problems.length)issues.push([g.page.viewportSize(),label,problems])
    }
    for(const [width,height] of list){
      await g.page.setViewportSize({width,height})
      await g.run(100)
      await check('reef')
      await g.go(plant)
      await check('placement')
      await click(g,'choose')
      await check('species')
      await click(g,'species:1','cancel')
      await g.go('#shop')
      await check('discoveries')
      await g.go('pick:2')
      await check('corals')
      await g.back()
      await g.go('#journal')
      await check('log')
      for(const tab of [1,2,3,0]){
        await g.go('logtab:'+tab)
        await check('log '+tab)
      }
      await g.back()
      await g.go('#chapter')
      await check('route')
      await g.go('#panel [data-go="songbook"]')
      await check('songbook')
      await g.back()
      await g.go('#pause')
      await check('pause')
      await g.go('settings')
      await check('settings')
      await g.back()
      await g.none()
    }
    assert.deepEqual(issues,[])
  })
}

run('gesture',{reef:'four',mode:'touch',width:375,height:667},async g=>{
  const initial=await g.save()
  const a=g.position(initial,0),b=g.position(initial,1)
  await g.go(move)
  await g.pointer(a);assert(await g.has('#helper'))
  await g.pointer(b);await g.run(540)
  let r=await g.save()
  assert.deepEqual(coords(r.coral(0)),coords(initial.coral(1)))
  assert.deepEqual(coords(r.coral(1)),coords(initial.coral(0)))
  assert.equal(await field(g.page),'pulse')
  await g.go('#backstep')
  assert.deepEqual(coords((await g.save()).coral(0)),coords(initial.coral(0)))
  await g.go(move);await g.pointer(a)
  const dest=g.xy(170,83)
  await g.pointer(dest)
  await g.run(450);r=await g.save()
  assert(Math.abs(r.coral(0).x-170)<6&&Math.abs(r.coral(0).y-83)<6)
  await click(g,care)
  await g.pointer(dest)
  assert.match(await type(g.page),/page-care/)
  await g.back()
  await g.go('#pause')
  await click(g,'settings','pref:contrast','pref:hold','relax','quality:2','dismiss')
  assert.deepEqual(await g.page.evaluate(()=>['still','contrast'].map(c=>document.body.classList.contains(c))),[true,true])
  const settings=JSON.parse(await stored(g.page,PREF))
  assert(settings.contrast&&settings.still&&settings.dim&&!settings.hold&&settings.quality===2)
  await g.run(8000)
  assert.equal((await g.save()).s[F.RELAX],1)
  await g.go('#pause')
  await click(g,'#panel [data-go="zen"]')
  assert(await g.has('#restore-view'))
  await g.go('#restore-view')
  assert(await g.has('#dock'))
})

run('drag',{reef:'four'},async g=>{
  const before=await g.save()
  const pg=g.page
  const initial=g.position(before,0),second=g.position(before,1)
  await pg.mouse.move(initial.x,initial.y)
  await pg.mouse.down()
  await pg.mouse.move(second.x,second.y,{steps:6})
  assert(await g.has('#helper'))
  await pg.mouse.up()
  await g.run(500)
  const moved=await g.save()
  assert.deepEqual(coords(moved.coral(0)),coords(before.coral(1)))
  await pg.keyboard.press('z')
  assert.deepEqual(coords((await g.save()).coral(0)),coords(before.coral(0)))
  await g.go('#shop')
  await click(g,'pick:2','buy:2','buy:2')
  await g.run(600)
  assert.equal((await g.save()).s[F.GARDEN],2)
  await g.go('refund:2')
  await g.go('refundnow:2')
  await g.run(600)
  const refunded=await g.save()
  assert.equal(refunded.s[F.GARDEN],0)
  assert(refunded.s[F.LIGHT]>=before.s[F.LIGHT])
  await g.go('#backstep')
  assert.equal((await g.save()).s[F.GARDEN],2)
})

run('controller',{reef:'first',mode:'pad'},async g=>{
  assert(await g.has('#prompts'))
  await g.button(3)
  assert.match(await type(g.page),/page-grow/)
  await g.button(1)
  await g.button(7)
  assert.equal(await field(g.page),'plant')
  await g.button(2)
  await g.pad(6,true)
  await g.pad('stick',[.91,0]);await g.run(190)
  await g.pad('stick',[0,0]);await g.pad(6,false)
  await g.button(1);await g.none()
  await g.button(9)
  assert.equal(await g.panel(),'Paused')
  await g.go('settings')
  await g.focus('input[data-volume="effects"]')
  await g.button(14)
  assert.equal(JSON.parse(await stored(g.page,PREF)).effects,71)
  await g.button(1);await g.button(1)
  await g.pad(0,true)
  await g.pad('connect',false)
  await g.run(1200)
  assert(!await g.has('#prompts'))
  assert.match(await g.page.locator('#notices').innerText(),/disconnected/)
  await g.page.keyboard.press('5')
  assert.match(await type(g.page),/page-grow/)
  await g.page.keyboard.press('Escape')
  await g.pad('connect',true)
  await g.pad(0,false)
  await g.button(8)
  assert.match(await type(g.page),/page-log/)
  await g.button(1);await g.none()
})

run('deliberate',{reef:'four',mode:'keys'},async g=>{
  const pg=g.page
  await pg.keyboard.press('5')
  await g.focus('[data-go="buy:2"]')
  await pg.keyboard.down('Enter')
  await pg.keyboard.down('Enter')
  await pg.keyboard.down('Enter')
  await pg.keyboard.up('Enter')
  await g.run(900)
  assert.equal((await g.save()).q('ranks'),1,'Holding Enter must only buy one discovery')
  await g.back()
  await pg.evaluate(()=>{
    const joystick={index:1,mapping:'',connected:true,axes:[0,.7],buttons:[{pressed:true}]}
    Object.defineProperty(navigator,'getGamepads',{value:()=>[null,joystick]})
    window.dispatchEvent(Object.assign(new Event('gamepadconnected'),{gamepad:joystick}))
  })
  await g.run(1000)
  assert(!await g.has('#prompts'),'Ignore devices without a standard gamepad mapping')
  await g.none()
})

run('rehearsal',{reef:'stage6',mode:'keys',width:860,height:640},async g=>{
  const goal=()=>g.page.locator('#task').innerText()
  assert.match(await goal(),/Play the final call/)
  await click(g,'#task','startcall')
  assert.match(await goal(),/Phrase 1 of 3/)
  await g.pulse()
  await g.run(850)
  await g.pulse()
  await g.run(2700)
  assert.match(await goal(),/Phrase 2 of 3/)
  await g.back()
  await g.run(1000)
  assert.match(await goal(),/Play the final call/)
  await click(g,'#task','startcall')
  assert.match(await goal(),/Phrase 1 of 3/)
  await g.go('#pause')
  await g.go('settings')
  await g.go('relax')
  await g.go('dismiss')
  await g.go('#call-cancel')
  await g.run(400)
  assert.match(await goal(),/Play the final call/)
  const reef=await g.save()
  assert.equal(reef.s[F.DEPTH],6)
  assert(reef.q('valid'))
  assert.equal(reef.s[F.RUN],0)
  await click(g,'#task','startcall')
  await g.pulse()
  await g.run(600)
  await g.page.reload()
  await waitPage(g.page,'#water')
  assert.match(await goal(),/Play the final call/)
})

run('archive',{reef:'stage3',mode:'mouse',width:1260,height:730},async g=>{
  const pg=g.page
  const slot=await g.save()
  await click(g,'#pause','save')
  const [download]=await Promise.all([pg.waitForEvent('download'),g.go('export')])
  assert.equal(await download.failure(),null)
  const text=await readFile(await download.path(),'utf8')
  const archived=unpack(mod,text)
  assert.equal(archived.reef.s[F.DEPTH],3)
  assert.equal(archived.reef.q('ranks'),slot.q('ranks'))
  await click(g,'reset','close')
  assert.equal(await g.panel(),'Your saves')
  await click(g,'reset','confirmreset')
  assert.equal((await g.save()).s[F.SIZE],0)
  const original=await stored(pg,LIFE)
  assert.equal(unpack(mod,original).reef.s[F.DEPTH],3)
  const selectFile=async data=>{
    const [picker]=await Promise.all([pg.waitForEvent('filechooser'),g.go('importfile')])
    await picker.setFiles({name:'Whalelight.json',mimeType:'application/json',buffer:Buffer.from(data)})
  }
  await click(g,'#pause','save')
  await selectFile('{"boo":1}')
  await waitPage(pg,'#panel-status.error')
  assert.equal((await g.save()).s[F.SIZE],0)
  assert.equal(await stored(pg,LIFE),original)
  await selectFile(text)
  await waitPage(pg,'#panel.page-import')
  assert.equal(await g.panel(),'Open this reef?')
  await g.go('confirmimport')
  const restored=await g.save()
  assert.equal(restored.s[F.DEPTH],3)
  assert.equal(restored.s[F.LIGHT],archived.reef.s[F.LIGHT])
  await click(g,'#pause','save','lifeboat','recover')
  assert.equal((await g.save()).s[F.SIZE],0)
  await click(g,'#pause','save','lifeboat','recover')
  assert.equal((await g.save()).s[F.DEPTH],3)
  await pg.goto(g.base+'play/?new')
  await waitPage(pg,'#panel.page-reset')
  assert.equal(new URL(pg.url()).search,'')
  await g.go('close')
  await g.none()
  await pg.reload()
  await waitPage(pg,'#water')
  assert.equal((await g.save()).s[F.DEPTH],3)
})

run('art',{mode:'touch',width:390,height:844,deviceScaleFactor:2},async g=>{
  const painting=name=>g.requests.some(([status,url])=>status===200&&url.endsWith('/art/'+name+'.webp'))
  for(const file of ['garden','drifters','lagoon','fringe','pilgrim'])assert(painting(file),file)
  const deeper=['lineage0','lineage1','lineage2','voyagers','cradle','cavern','calf']
  assert(!deeper.some(painting))
  await click(g,'#pause','save')
  const [picker]=await Promise.all([g.page.waitForEvent('filechooser'),g.go('importfile')])
  const save=pack(at('complete'))
  await picker.setFiles({name:'OpenWater.json',mimeType:'application/json',buffer:Buffer.from(save)})
  await waitPage(g.page,'#panel.page-import')
  await g.go('confirmimport')
  await g.run(350)
  assert.equal((await g.save()).s[F.DEPTH],7)
  await g.page.waitForLoadState('networkidle')
  for(const file of deeper)assert(painting(file),file+' missing after import')
  await g.run(4700,150)
  assert.equal(await g.page.locator('#where').innerText(),'Open Water')
  await g.none()
  await g.page.reload()
  await waitPage(g.page,'#water')
  await g.run(2000)
  assert.equal((await g.save()).s[F.DEPTH],7)
  assert.equal(await g.page.locator('#where').innerText(),'Open Water')
})

run('corruption',{hooks:pg=>pg.addInitScript(([back,save,backup])=>{
  localStorage.setItem(back,backup)
  localStorage.setItem(save,'{"bad":')
},[BACK,SAVE,pack(at('dive1'))])},async g=>{
  assert.equal(await g.panel(),'Backup restored')
  await g.go('dismiss')
  const r=await g.save()
  assert.equal(r.s[F.DEPTH],1)
  assert.equal(r.q('ready'),1)
})

run('quota',{mode:'mouse',hooks:pg=>pg.addInitScript(key=>{
  const put=Storage.prototype.setItem
  Storage.prototype.setItem=function(k,v){
    if(k===key)throw new DOMException('Storage full','QuotaExceededError')
    return put.call(this,k,v)
  }
},SAVE)},async g=>{
  assert.match(await g.page.locator('#notices').innerText(),/Export/)
  const p=g.xy(450,275)
  await g.pulse(p);await g.pulse(p);await g.run(1700);await g.pulse(p)
  await click(g,'#pause','save')
  assert.match(await g.page.locator('#panel').innerText(),/storage is unavailable/)
  const [file]=await Promise.all([g.page.waitForEvent('download'),g.go('export')])
  const r=unpack(mod,await readFile(await file.path(),'utf8')).reef
  assert.equal(r.s[F.SHOAL],1)
  assert.equal(await stored(g.page),null)
})

run('conflict',{reef:'stage2'},async g=>{
  const other=await g.ctx.newPage()
  await other.goto(g.base+'play/')
  await waitPage(other,'#water')
  await waitPage(g.page,'#panel.page-conflict')
  const latest=await stored(g.page)
  await g.page.keyboard.press('Escape')
  assert.equal(await g.panel(),'Which reef to keep?')
  await g.run(8700)
  assert.equal(await stored(g.page),latest)
  await g.go('takeover')
  await g.none()
  await waitPage(other,'#panel.page-conflict')
  assert.equal(await stored(other,BACK),latest)
  await other.close()
})

run('rest',{reef:'stage3',age:50000},async g=>{
  const r=at('stage3')
  const awards=r.rest(50000)
  assert.equal(awards.seconds,r.q('cap'))
  assert.equal(await g.panel(),'Welcome back')
  assert.match(await g.page.locator('#panel').innerText(),/Time cap/)
  const result=await g.save()
  assert.equal(result.s[F.LIGHT],r.s[F.LIGHT])
  assert.equal(result.s[F.FOOD],r.s[F.FOOD])
  assert.equal(result.s[F.DEPTH],3)
  await g.go('dismiss')
  await g.page.reload()
  await waitPage(g.page,'#water')
  await g.none()
  assert.equal((await g.save()).s[F.LIGHT],r.s[F.LIGHT])
})

// Visibility is simulated so all engines share the same deterministic clock.
run('suspend',{reef:'stage3'},async g=>{
  const visibility=hidden=>g.page.evaluate(value=>{
    Object.defineProperty(document,'hidden',{value,configurable:true})
    Object.defineProperty(document,'visibilityState',{value:value?'hidden':'visible',configurable:true})
    document.dispatchEvent(new Event('visibilitychange'))
  },hidden)
  await visibility(true)
  const r=await g.save()
  await g.run(78500)
  const held=await g.save()
  assert.equal(held.s[F.CLOCK],r.s[F.CLOCK])
  assert.equal(held.s[F.LIGHT],r.s[F.LIGHT])
  await visibility(false)
  assert.equal(await g.panel(),'Welcome back')
  r.rest(78)
  assert.equal((await g.save()).s[F.LIGHT],r.s[F.LIGHT])
  await g.go('dismiss')
  await g.go('#pause')
  await visibility(true)
  await g.run(125000)
  await visibility(false)
  assert.equal(await g.panel(),'Paused')
  assert.equal((await g.save()).s[F.LIGHT],r.s[F.LIGHT])
})

// Meter the unmodified browser output downstream of the game's limiter.
// The compressor still feeds the real destination. No fake decoding.
const meter=pg=>pg.addInitScript(()=>{
  const Context=window.AudioContext
  const state=window.listenerProbe={created:0,rates:[],gains:[],buffers:[],levels:[]}
  window.AudioContext=class extends Context{
    constructor(opts){super(opts);state.ctx=this;state.created++}
    createGain(){
      const n=super.createGain()
      state.gains.push(n)
      return n
    }
    createDynamicsCompressor(){
      const compressor=super.createDynamicsCompressor(),analyser=this.createAnalyser()
      analyser.fftSize=1024
      compressor.connect(analyser)
      const signal=new Float32Array(analyser.fftSize)
      setInterval(()=>{
        analyser.getFloatTimeDomainData(signal)
        state.levels.push(Math.max(...signal))
      },50)
      return compressor
    }
    createBufferSource(){
      const source=super.createBufferSource()
      const start=source.start
      source.start=function(...args){
        state.rates.push(source.playbackRate.value)
        state.buffers.push(source.buffer?.duration||0)
        return start.apply(this,args)
      }
      return source
    }
  }
})
for(const mode of ['touch','mouse']){
  run('audio-'+mode,{mode,manual:false,prefs:null,width:mode==='touch'?390:1280,height:mode==='touch'?844:760,hooks:meter},async g=>{
    const pg=g.page
    const status=()=>pg.evaluate(()=>{
      const {created,gains,buffers,rates,ctx,levels}=window.listenerProbe
      return {created,playing:ctx?.state==='running',gains:gains.slice(0,6).map(n=>n.gain.value),buffers,rates,peak:Math.max(0,...levels)}
    })
    assert.equal((await status()).created,0)
    assert(!g.requests.some(([,url])=>url.endsWith('.mp3')))
    const center=g.xy(450,275)
    await g.pulse(center)
    await waitPage(pg,'#caption')
    assert.match(await pg.locator('#caption').textContent(),/on the night watch/)
    await pg.waitForFunction(()=>listenerProbe.buffers.some(b=>b>85)&&listenerProbe.levels.some(v=>v>.001),null,{timeout:7000})
    await g.pulse(center)
    await g.run(490)
    const first=await status()
    assert(first.playing)
    assert(first.peak>.001&&first.peak<1.05)
    assert.equal(first.created,1)
    assert(first.gains[4]<.43&&first.gains[5]<.56,'Music and effects duck below the speaking voice')
    assert(first.rates.some(r=>r<.65),'Sample pitched for the first coral')
    assert(g.requests.some(([,u])=>u.endsWith('/voices/watch.mp3')))
    await g.go('#caption')
    await g.run(700)
    assert((await status()).gains[4]>first.gains[4])
    await g.go('#audio');await g.run(480)
    assert((await status()).gains[0]<.001)
    await g.go('#audio');await g.run(480)
    assert((await status()).gains[0]>.7)
    await click(g,'#pause','settings')
    await pg.waitForFunction(()=>listenerProbe.ctx.state==='suspended')
    const mixer=pg.locator('input[data-volume="speech"]')
    await mixer.focus()
    await pg.keyboard.press('ArrowLeft')
    assert.equal(JSON.parse(await stored(pg,PREF)).speech,89)
    await g.go('dismiss')
    await pg.waitForFunction(()=>listenerProbe.ctx.state==='running')
    await g.run(420)
    const resumed=await status()
    assert(resumed.gains[1]>0&&resumed.gains[2]>0&&resumed.gains[3]>.78&&resumed.gains[3]<.86)
    assert.equal(resumed.created,1)
  })
}

run('corners',{mode:'touch',width:320,height:490},async g=>{
  const pg=g.page
  for(const [x,y] of [[450,285],[710,245],[800,245],[0,245],[900,470]]){
    const p=g.xy(x,y)
    await g.pulse(p)
    await g.run(480)
    const r=await g.save()
    assert.equal(r.s[F.SIZE],1)
    const tap=g.position(r,0)
    assert(await g.has('#caption'),'Caption should stay visible at '+JSON.stringify(tap))
    const front=await pg.evaluate(p=>document.elementFromPoint(p.x,p.y).id,tap)
    assert.equal(front,'water','First coral at '+JSON.stringify(tap)+' must be playable during the caption')
    await g.pulse(tap);await g.run(1700);await g.pulse(tap)
    await g.run(650);await g.go('#pause')
    await g.run(140)
    assert.match(await pg.locator('#notices').textContent(),/Dulse hatched/)
    await click(g,'save','reset','confirmreset')
  }
})

run('muted',{mode:'touch',width:360,height:640,hooks:meter},async g=>{
  const p=g.xy(450,275)
  await g.pulse(p)
  await g.run(720)
  await g.pulse(p)
  await g.run(1700)
  await g.pulse(p)
  await g.run(5100)
  assert.match(await g.page.locator('#caption').innerText(),/hatched/)
  assert.equal(await g.page.evaluate(()=>listenerProbe.created),0)
  assert(!g.requests.some(([,u])=>u.endsWith('.mp3')))
  assert.equal((await g.save()).s[F.SHOAL],1)
})

for(const mode of ['keys','pad','touch']){
  run('piece-'+mode,{mode,reef:'stage1',width:mode==='touch'?360:1260,height:mode==='touch'?640:780},async g=>{
    if(mode==='keys')await g.page.keyboard.press('n')
    else await click(g,'#journal','#panel [data-go="songbook"]')
    assert.equal(await g.panel(),'Across the sill')
    await g.go('piece:1')
    assert.equal(await g.panel(),'Held breath')
    await g.go('piece:0')
    assert.equal(await g.page.locator('.mark.achieved').count(),3)
    await g.go('pin:1')
    await g.none()
    const r=at('stage1')
    const mask=r.audition(0),n=31-Math.clz32(mask&-mask)
    await g.pulse(g.position(r,n))
    await g.run(7500)
    assert.equal((await g.save()).s[F.PERFORMED],1)
    await click(g,'#chapter','#panel [data-go="songbook"]')
    assert.equal(await g.panel(),'Held breath')
    await g.go('pin:2')
    await g.run(1300)
    assert.equal((await g.save()).s[F.PINNED],2)
    await g.go('#task')
    await g.go('pin:0')
    await g.run(600)
    assert.equal((await g.save()).s[F.PINNED],0)
  })
}

if(chosen.some(t=>!suites.some(s=>s.name===t)))throw Error('Unknown suite '+chosen.join(', '))
const local=process.env.BASE?null:await serve()
const base=process.env.BASE||local.base
assert(base.endsWith('/whalelight-chorus/'))
let failures=0
try{
  for(const engine of platform.length?platform:Object.keys(engines)){
    const browser=await launch(engines[engine])
    try{
      for(const {name,options,test} of suites){
        if(chosen.length&&!chosen.includes(name))continue
        const label=engine+'-'+name
        let g
        try{
          const start=Date.now()
          g=await gamePage(browser,base,{...options,reef:options.reef?at(options.reef):null})
          await test(g)
          g.healthy()
          console.log('ok',label,((Date.now()-start)/1000).toFixed(1)+'s')
        }catch(err){
          failures++
          await mkdir('test-results',{recursive:true})
          if(g)await g.screenshot('test-results/'+label+'.png').catch(()=>{})
          console.error('FAIL',label,err.stack,g?.errors)
        }finally{if(g)await g.ctx.close()}
      }
    }finally{await browser.close()}
  }
}finally{local?.server.close()}
if(failures)process.exitCode=1
