// Build comparison reefs by returning the upgrades on an earned save, then
// rebuying through the shop ABI. No money, gates, timing or unlocks are
// overwritten, even when a probe only needs one tick of play.
import assert from 'node:assert/strict'
import {at,gather} from './fixtures.mjs'
import {mod} from './voyage.mjs'
import {F,E,Reef} from '../play/core.js'
import {branches} from '../play/atlas.js'

export const clone=r=>new Reef(mod,r.snapshot())
export function buy(r,b,level=r.s[F.TALENT+b]+1,passive=false){
  const name=branches[b].name
  while(r.s[F.TALENT+b]<level){
    const next=r.s[F.TALENT+b]+1
    const price=r.q('price',b,next)
    const balance=r.s[F.LIGHT]
    assert(r.do('buy',b),name+' '+next+' needs '+price+' light, balance '+balance)
    assert.equal(r.s[F.LIGHT],balance-price)
    assert.equal(r.s[F.TALENT+b],next)
    if(!passive)for(let i=0;i<7;i++)if(r.q('automation',i)&&r.s[F.AUTO]&(1<<i))assert(r.do('auto',i))
  }
  return r
}
export function base(key='complete'){
  const r=at(key)
  assert(r.do('refund',-1))
  assert(r.do('relax',0))
  if(r.s[F.DEPTH]===7)assert(r.do('variation',0))
  r.step(950)
  if(r.s[F.CHANGE]<220)r.step(r.s[F.CHANGE]+1)
  r.rest(r.q('cap'))
  assert.equal(r.s[F.BLESSING],0)
  assert(r.q('valid'))
  return clone(r)
}
export const level=(b,n,key)=>buy(base(key),b,n)
export function compare(b,next,config=()=>{},key){
  const a=level(b,next-1,key)
  config(a)
  const r=clone(a),s=clone(a)
  buy(s,b)
  gather(s)
  return [r,s]
}
export function ping(r,n=0,ticks=0){
  gather(r)
  assert(r.do('ping',n))
  return gather(r,ticks)
}
export const hits=(events,source=1)=>events.filter(e=>e[0]===E.sound && e[4]===source)
export const waves=(events,source=1)=>events.filter(e=>e[0]===E.wave && e[2]===source)
export const route=(r,n=0)=>r.route(r.coral(n)).nodes
export const length=(r,i=0)=>route(r,i).length
export const ids=r=>Array.from({length:r.s[F.SIZE]},(_,i)=>i)
export const dist=(r,i,j)=>Math.hypot(r.coral(i).x-r.coral(j).x,r.coral(i).y-r.coral(j).y)
export const hand=(r,i=0)=>hits(ping(r,i))[0][2]
export function sync(r,n=0,wait=F.INTERVAL){
  r.step(wait)
  assert(r.q('timing',n)>0)
  return ping(r,n)
}
export function fillChorus(r) {
  if(!r.s[F.VOICE])throw Error('Learn Duet first')
  if(r.s[F.LAST]<0)ping(r)
  for(let j=0;r.s[F.BLOOM]<6&&j<6;j++)sync(r)
  assert.equal(r.s[F.BLOOM],6)
}
export function sing(r){
  fillChorus(r)
  gather(r)
  assert(r.do('chorus'))
  return gather(r)
}
export function newGuest(r){
  if(!r.s[F.VISITOR]){
    r.step(r.s[F.WAIT]+1)
    assert(r.s[F.VISITOR])
  }
  return r.s[F.VISITOR]
}
export function move(r,i,x,y){
  assert(r.do('move',i,x,y),'Could not move coral '+i+' to '+x+','+y)
}
