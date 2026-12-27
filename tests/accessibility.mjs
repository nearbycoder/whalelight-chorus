// Run axe against real pages, then check the computed control names while
// text, prices and captions change. axe is a development dependency only.
import assert from 'node:assert/strict'
import axe from 'axe-core'
import {chromium,webkit,firefox} from 'playwright'
import {serve,prefix} from '../scripts/serve.mjs'
import {F} from '../play/core.js'
import {gamePage} from './driver.mjs'
import {at} from './fixtures.mjs'
import {launch} from './engine.mjs'

const types={chromium,webkit,firefox,chrome:chromium}
const args=process.argv.slice(2)
const targets=args.length?args:['chromium','webkit','firefox']
for(const key of targets)assert(key in types,'Unknown engine: '+key)
const local=process.env.BASE?null:await serve()
const base=process.env.BASE||local.base
assert.equal(new URL(base).pathname,prefix)
const sizes=[[320,490],[320,568],[360,640],[375,667],[390,510],[390,844],[430,932],
  [568,320],[640,360],[667,375],[844,390],[896,414],[768,1024],[820,1180],
  [1024,768],[1280,720],[1366,768],[1440,900],[1536,864],[1920,1080],[2560,1080]]
const problems=[],review=new Set()
let engine,scans
async function scan(page,state){
  if(!await page.evaluate(()=>!!window.axe))await page.addScriptTag({content:axe.source})
  const report=await page.evaluate(async()=>{
    const {violations,incomplete}=await axe.run(document,{resultTypes:['violations','incomplete']})
    return {violations:violations.flatMap(v=>v.nodes.map(n=>[v.id,v.impact,n.target,n.failureSummary])),
      incomplete:incomplete.map(problem=>problem.id)}
  })
  for(const id of report.incomplete)review.add(id)
  for(const issue of report.violations)problems.push([engine,state,...issue])
  scans++
}
async function name(page,selector,pattern){
  const loc=page.locator(selector)
  assert(await loc.isVisible(),selector+' is hidden')
  const header=(await loc.ariaSnapshot()).split('\n')[0]
  const text=header.match(/^- button "([^"]+)"/)?.[1]
  assert(text,'Missing accessible name on '+selector+' · '+header)
  if(typeof pattern==='string')assert.equal(text,pattern,selector+' · '+header)
  else assert.match(text,pattern,selector+' · '+header)
}
async function hint(page,selector,pattern){
  const content=await page.locator(selector).evaluate(el=>document.getElementById(el.getAttribute('aria-describedby'))?.textContent)
  assert.match(content||'',pattern,selector+' description')
}
async function checkSizes(page,label,verify){
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height})
    await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>ok(true))))
    await verify()
    await scan(page,label+' '+width+'x'+height)
  }
}
async function home(browser){
  const p=await browser.newPage({reducedMotion:'reduce',locale:'en-US'})
  p.setDefaultTimeout(local?12000:39000)
  try{
    await p.goto(base)
    await p.evaluate(()=>document.fonts.ready.then(()=>true))
    await checkSizes(p,'home',async()=>{
      await name(p,'#sound','Sound off')
      await hint(p,'#sound',/water sounds/)
    })
    for(const [width,height] of [[1440,900],[390,844]]){
      await p.setViewportSize({width,height})
      await p.locator('#sound').click()
      await name(p,'#sound','Sound on')
      await scan(p,'sound on '+width)
      await p.locator('#sound').click()
      await name(p,'#sound','Sound off')
      await p.locator('#watch').click()
      const film=p.locator('#film')
      await p.waitForFunction(()=>document.querySelector('#film').readyState>=2)
      await film.evaluate(v=>v.pause())
      for(const height of [720,1080]){
        if(height===1080)await p.locator('#quality').click()
        await p.waitForFunction(h=>{
          const v=document.querySelector('#film')
          return v.videoHeight===h&&v.readyState>=2&&v.textTracks[0]?.cues?.length===20
        },height)
        await name(p,'#quality',height+'p')
        await hint(p,'#quality',height===720?/Switch to 1080p/:/Switch to 720p/)
        for(const cc of [true,false]){
          await name(p,'#cc','CC')
          await hint(p,'#cc',/English captions/)
          assert.equal(await p.locator('#cc').getAttribute('aria-pressed'),String(cc))
          assert.equal(await film.evaluate(v=>v.textTracks[0].mode),cc?'showing':'disabled')
          await scan(p,'player '+width+' · '+height+'p, CC '+cc)
          await p.locator('#cc').click()
        }
      }
      await p.locator('#quality').click()
      await p.waitForFunction(()=>document.querySelector('#film').videoHeight===720)
      await p.locator('#trailer [data-close]').click()
      await p.locator('#enlarge').click()
      await scan(p,'gallery '+width)
      await p.keyboard.press('Escape')
    }
    for(let j=1;j<=3;j++){
      await p.locator('#ping').click()
      await scan(p,'ping '+j)
    }
  }finally{await p.close()}
}
async function withGame(browser,reef,work,width=1366,height=768){
  const game=await gamePage(browser,base,{width,height,manual:false,reef})
  try{await work(game,game.page)}
  finally{await game.close()}
}
async function labels(page){
  await name(page,'#wealth',/^[\d.,]+[kM]? Light [\d.,]+[kM]? Plankton$/)
  await hint(page,'#wealth',/Open resource details/)
  await name(page,'#chapter',new RegExp(await page.locator('#where').innerText()))
  await hint(page,'#chapter',/whale route and goals/)
}
async function reef(browser){
  await withGame(browser,null,async(g,p)=>{
    await checkSizes(p,'new reef',async()=>labels(p))
    await name(p,'#wealth','0 Light 0 Plankton')
    await p.keyboard.press('Space')
    await name(p,'#caption',/Mara.*Hydrophone.*on the night watch/i)
    await scan(p,'opening dispatch')
  })
  await withGame(browser,at('stage5'),async(g,p)=>{
    await checkSizes(p,'mature reef',async()=>{
      await labels(p)
      await name(p,'#current',/Meadow|Lanterns|Sound/)
      await name(p,'#school',/^School \d+ \/ \d+ active/)
      await name(p,'#chorus',/Chorus/)
    })
    await hint(p,'#wealth',/light, [\d,]+ plankton/)
    for(const [width,height] of [[1366,768],[390,844]]){
      await p.setViewportSize({width,height})
      const visit=async(...items)=>{
        for(const item of items){
          if(item==='back')await p.keyboard.press('Escape')
          else if(item.startsWith('key '))await p.keyboard.press(item.slice(4))
          else if(item.startsWith('scan '))await scan(p,item.slice(5)+' '+width)
          else await g.go(item)
        }
      }
      await visit('#shop','scan upgrades','pick:2','scan corals','automation','scan automation','dismiss',
        '#chapter','scan map','songbook','scan songbook','dismiss','#journal','scan log',
        'logtab:1','scan recordings','logtab:2','scan lineages','logtab:3','scan records','dismiss',
        'key 4','key Enter','scan care','change','scan species','dismiss',
        'key 1','key s','scan school','dismiss','key v','scan visitors','dismiss',
        '#current','scan tide','dismiss','#wealth','scan resources','dismiss',
        '#pause','scan pause','settings','scan settings','dismiss','#pause','save','scan saves','dismiss',
        '#pause','help','scan help','dismiss','#pause','credits','scan credits','dismiss')
    }
  })
  for(const [id,reef] of [['first purchase',at('first')],['full chorus',at('charge')],['visitor',at('guest')],['finale',at('stage6')],['aquarium',at('complete')]]){
    await withGame(browser,reef,async(g,p)=>{
      await labels(p)
      if(id==='full chorus')await name(p,'#chorus','Chorus')
      if(id==='visitor')await name(p,'#visitor',/\d+s/)
      if(id==='first purchase'){
        await g.go('#shop')
        await name(p,'[data-go="pick:2"]',/^Corals \d+/)
        await hint(p,'[data-go="pick:2"]',/Affordable/)
        await g.go('buy:2')
        await scan(p,'after buying Sun fan')
        await g.go('peek:3')
      }
      if(id==='finale'){
        await g.go('#task')
        await scan(p,'call introduction')
        await g.go('startcall')
        await name(p,'#chapter',/Hush Harbour/)
      }
      if(id==='aquarium')assert(reef.s[F.DEPTH]===7)
      await scan(p,id)
    },390,844)
  }
}
try{
  for(engine of targets){
    scans=0
    const browser=await launch(types[engine],engine==='chrome'?{channel:'chrome'}:{})
    try{await home(browser);await reef(browser)}
    finally{await browser.close()}
    console.log(engine,scans,'axe scans · violations:',problems.filter(v=>v[0]===engine).length,'· review manually:',[...review].join(', ')||'none')
  }
}finally{local?.server.close()}
if(problems.length){
  const distinct=new Map(problems.map(x=>[x[0]+' '+x[2]+' '+x[4],x]))
  console.error([...distinct.values()].slice(0,40))
  process.exitCode=1
}
