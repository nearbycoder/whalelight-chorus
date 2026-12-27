// Browser-only input adapter. The game has no test API. We operate real
// controls and read ordinary save files. Our manual clock supplies regular
// animation frame timestamps, also used by the real-time trailer capture.
import assert from 'node:assert/strict'
import {measureField,onScreen} from '../play/layout.js'
import {F} from '../play/core.js'
import {SAVE,unpack} from '../play/save.js'
import {mod} from './voyage.mjs'
import {placeSave} from './fixtures.mjs'

function frameClock(mode){
  let time=0,next=0,queue=new Map()
  const start=Date.now()
  Date.now=()=>Math.round(start+time)
  Object.defineProperty(performance,'now',{value:()=>time,configurable:true})
  window.requestAnimationFrame=fn=>{const n=++next;queue.set(n,fn);return n}
  window.cancelAnimationFrame=id=>queue.delete(id)
  // Use virtual time for temporary feedback as well. CSS and DOM events
  // remain native browser features.
  const timers=new Map()
  const rawSet=window.setTimeout,rawClear=window.clearTimeout
  window.setTimeout=(fn,delay,...args)=>{
    if(typeof fn!=='function'||delay<1000)return rawSet(fn,delay,...args)
    const id=-(++next)
    timers.set(id,{fn,at:time+delay,args})
    return id
  }
  window.clearTimeout=id=>id<0?timers.delete(id):rawClear(id)
  const frame=dt=>{
    time+=dt
    const batch=queue
    queue=new Map()
    batch.forEach(f=>f(time))
    for(const [id,t] of timers)if(time>=t.at){timers.delete(id);t.fn(...t.args)}
  }
  window.testFrames=(duration,step=425)=>{
    while(duration>step+.001){frame(step);duration-=step}
    if(duration>0)frame(duration)
    return time
  }
  if(mode==='pad'){
    let connected=true
    const pad={id:'Standard controller emulator',index:0,mapping:'standard',connected,axes:[0,0,0,0],
      buttons:Array.from({length:17},()=>({value:0,pressed:false,touched:false}))}
    Object.defineProperty(navigator,'getGamepads',{value:()=>connected?[pad]:[null]})
    window.testPad=(i,down,dt=17)=>{
      if(i==='connect')pad.connected=connected=down
      else if(i==='stick')pad.axes=[...down,0,0]
      else pad.buttons[i]={value:down?1:0,pressed:down,touched:down}
      frame(dt)
    }
  }
}

export async function gamePage(browser,base,{
  width=1280,height=800,mode='mouse',manual=true,deviceScaleFactor=1,
  reef=null,prefs={mute:true,quality:0},age=0,extra='',reducedMotion='reduce',hooks
}={}){
  const ctx=await browser.newContext({
    viewport:{width,height},deviceScaleFactor,hasTouch:mode==='touch',
    isMobile:mode==='touch'&&browser.browserType().name()!=='firefox',
    reducedMotion,acceptDownloads:true,locale:'en-US'
  })
  const page=await ctx.newPage()
  page.setDefaultTimeout(8000)
  const errors=[],requests=[]
  page.on('pageerror',err=>errors.push(err.stack||err.message))
  page.on('response',r=>{requests.push([r.status(),r.url()]);if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  if(reef||prefs)await placeSave(page,reef,prefs||{},age)
  if(manual)await page.addInitScript(frameClock,mode)
  if(hooks)await hooks(page)
  await page.goto(base+'play/'+extra,{waitUntil:'domcontentloaded'})
  try{await page.waitForFunction(()=>document.querySelector('#water')?.clientWidth>0,null,{polling:25,timeout:20000})}
  catch(e){throw new Error('Game startup failed '+errors.join(' / ')+' '+e.message)}
  const game=new Player(ctx,page,{base,width,height,mode,manual,errors,requests})
  await page.evaluate(()=>document.fonts.ready.then(()=>true))
  if(manual)await game.run(17)
  game.healthy()
  return game
}

export class Player{
  constructor(ctx,page,options){
    this.ctx=ctx
    this.page=page
    Object.assign(this,options)
    this.field=measureField(this.width,this.height)
  }
  healthy(){assert.deepEqual(this.errors,[],'Browser errors: '+this.errors.join(' / '))}
  async close(){await this.ctx.close();this.healthy()}
  async run(ms,step=425){
    if(!this.manual)return this.page.waitForTimeout(ms)
    const time=await this.page.evaluate(([d,s])=>window.testFrames(d,s),[ms,step])
    this.healthy()
    return time
  }
  async save(){
    const txt=await this.page.evaluate(k=>localStorage.getItem(k),SAVE)
    return unpack(mod,txt).reef
  }
  xy(x,y){return onScreen(this.field,x,y)}
  position(r,n){const {x,y}=r.coral(n);return this.xy(x,y)}
  async pad(i,down){return this.page.evaluate(([n,d])=>window.testPad(n,d),[i,down])}
  async button(i){await this.pad(i,true);await this.pad(i,false)}
  async pointer({x,y}){
    if(this.mode==='touch')return this.page.touchscreen.tap(x,y)
    if(this.mode!=='mouse')throw Error('Pointer forbidden on '+this.mode)
    await this.page.mouse.click(x,y)
  }
  async pulse(p){
    if(this.mode==='keys')return this.page.keyboard.press('Space')
    if(this.mode==='pad')return this.button(0)
    return this.pointer(p)
  }
  async sustain(p,duration){
    const pg=this.page
    if(this.mode==='keys')await pg.keyboard.down('Space')
    if(this.mode==='pad')await this.pad(0,true)
    if(this.mode==='mouse'){await pg.mouse.move(p.x,p.y);await pg.mouse.down()}
    if(this.mode==='touch'){
      // Chromium's touch input protocol supplies real trusted contact,
      // including a long press. Other engines use a series of native taps.
      if(this.ctx.browser().browserType().name()==='chromium'){
        this.cdp??=await this.ctx.newCDPSession(pg)
        await this.cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:p.x,y:p.y}]})
      }else{
        let left=duration
        while(left>0){await this.pointer(p);await this.run(Math.min(left,1700));left-=1700}
        return
      }
    }
    await this.run(duration)
    if(this.mode==='keys')await pg.keyboard.up('Space')
    if(this.mode==='pad')await this.pad(0,false)
    if(this.mode==='mouse')await pg.mouse.up()
    if(this.mode==='touch')await this.cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }
  async back(){
    if(this.mode==='pad')return this.button(1)
    if(this.mode==='keys')return this.page.keyboard.press('Escape')
    return this.go('dismiss')
  }
  select(command){return command.startsWith('#')||command.startsWith('[')?command:'[data-go="'+command+'"]'}
  async focus(selector){
    const page=this.page
    const said=[]
    for(let j=0;j<72;j++){
      const current=await page.evaluate(sel=>{
        const e=document.activeElement
        return [e?.matches(sel)&&!e?.disabled,e?.dataset.go||e?.dataset.tool||e?.id||e?.nodeName]
      },selector)
      if(current[0])return
      said.push(current[1])
      if(this.mode==='pad')await this.button(5)
      else await page.keyboard.press('Tab')
    }
    throw Error('Could not reach '+selector+' on '+this.mode+'. Visited '+said.join(', '))
  }
  async go(command){
    const selector=this.select(command)
    const node=this.page.locator(selector).first()
    if(this.mode==='pad'||this.mode==='keys'){
      await this.focus(selector)
      if(this.mode==='pad')await this.button(0)
      else await this.page.keyboard.press('Enter')
    }else if(this.mode==='touch')await node.tap()
    else await node.click()
    this.healthy()
  }
  async has(cmd){return this.page.locator(this.select(cmd)).first().isVisible()}
  async panel(){return this.page.locator('#panel[open] h2').textContent({timeout:2200})}
  async none(){assert.equal(await this.page.locator('dialog[open]').count(),0)}
  async screenshot(path){await this.page.screenshot({path})}
}
