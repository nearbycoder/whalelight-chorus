// Playable save points earned exclusively by normal ABI calls. These are
// shared by the browser tests, the screen captures and the trailer editor.
import assert from 'node:assert/strict'
import {journey,mod,plantNext} from './voyage.mjs'
import {F,Reef} from '../play/core.js'
import {SAVE,PREF,pack} from '../play/save.js'

let scenes
export function scenesForTest() {
  if(scenes)return scenes
  scenes={}
  const bank=(name,r)=>{scenes[name]??=r.snapshot()}
  const {r}=journey('paths',{
    completion:true,
    onStage(r,{stage}){bank('stage'+stage,r)},
    onReady(r){bank('dive'+r.s[F.DEPTH],r)},
    onTick(r){
      const s=r.s
      if(r.q('ready'))bank('dive'+s[F.DEPTH],r)
      if(s[F.SIZE]===3)bank('three',r)
      if(s[F.VISITOR]&&s[F.FOOD]>=r.q('greeting'))bank('guest',r)
      if(s[F.SHOAL]>=3&&s[F.VOICE]&&s[F.BLOOM]===6)bank('charge',r)
    }
  })
  bank('complete',r)
  const solo=new Reef(mod)
  assert(plantNext(solo))
  assert(solo.do('ping',0))
  solo.step(34)
  assert(solo.do('ping',0))
  bank('dulse',solo)
  const duo=new Reef(mod,solo.snapshot())
  assert(plantNext(duo))
  while(duo.s[F.LIGHT]<duo.q('price',2,1)){duo.step(34);assert(duo.do('ping',0))}
  bank('first',duo)
  solo.step(40)
  assert(solo.do('ping',0))
  while(solo.s[F.SIZE]<4){
    if(solo.s[F.FOOD]>=solo.q('seed'))assert(plantNext(solo))
    solo.step(34);solo.do('ping',0)
  }
  while(solo.s[F.LIGHT]<400){solo.step(34);solo.do('ping',0)}
  bank('four',solo)
  assert(solo.do('buy',2))
  assert(solo.do('change',0,1))
  bank('fan',solo)
  assert(solo.do('buy',2));assert(solo.do('change',0,2))
  bank('split',solo)
  return scenes
}
export function at(name){
  if(name==='new')return new Reef(mod)
  const state=scenesForTest()[name]
  if(!state)throw Error('Unknown saved scene '+name)
  return new Reef(mod,state)
}
export async function placeSave(page,reef,settings={},age=0){
  const save=reef?pack(reef,Date.now()-age*1000):null
  await page.addInitScript(([key,save,prefs,settings])=>{
    if(window!==window.top||sessionStorage.getItem('visited'))return
    sessionStorage.setItem('visited','1')
    if(save)localStorage.setItem(key,save)
    if(Object.keys(settings).length)localStorage.setItem(prefs,JSON.stringify(settings))
  },[SAVE,save,PREF,settings])
}
export function gather(r,ticks=0){
  const records=[]
  const collect=(kind,...data)=>records.push([kind,...data])
  r.drain(collect)
  while(ticks>0) {
    const dt=Math.min(25,ticks)
    assert(r.step(dt))
    ticks-=dt
    r.drain(collect)
  }
  return records
}
