import assert from 'node:assert/strict'
import test from 'node:test'
import {at,gather} from './fixtures.mjs'
import {F,E} from '../play/core.js'
import {pieces,firstVoice,finished} from '../play/pieces.js'
import {buy,clone,ids,ping} from './probes.mjs'

function checkPreview(r,i){
  const before=r.snapshot()
  const starts=r.audition(i)
  for(const n of ids(r)){
    const mask=r.audition(i,n)
    assert.equal(mask===7,!!(starts&(1<<n)))
    if(i+1===r.s[F.PINNED]){
      const trace=r.route(r.coral(n))
      assert.equal(trace.matched,mask)
    }
  }
  assert.deepEqual(r.snapshot(),before)
  return starts
}
for(const [i,item] of pieces.entries()){
  test('Songbook · '+item.title,()=>{
    const r=at('complete')
    if(i===9)for(const n of ids(r))assert(r.do('pitch',n,4))
    const depth=r.q('pieceDepth',i)
    if(depth>0){
      const locked=at('stage'+(depth-1))
      const before=locked.snapshot()
      assert.equal(locked.do('pin',i+1),0)
      assert.equal(locked.audition(i),0)
      assert.deepEqual(locked.snapshot(),before)
    }
    assert(r.do('pin',i+1))
    const starts=checkPreview(r,i)
    assert(starts,'Finishable on a real reef')
    const n=firstVoice(starts)
    const wrong=ids(r).find(k=>!(starts&(1<<k)))
    if(wrong!==undefined){
      const a=clone(r)
      const signals=ping(a,wrong)
      assert(signals.some(e=>e[0]===E.practice&&e[3]!==7))
      assert.equal(a.s[F.PERFORMED],0)
      assert.equal(a.s[F.PINNED],i+1)
      assert(a.do('pin',0))
    }
    const control=clone(r)
    assert(control.do('pin',0))
    ping(control,n)
    const signals=ping(r,n)
    assert(signals.some(e=>e[0]===E.performed&&e[1]===i&&e[2]===n))
    assert.equal(r.s[F.PERFORMED],1<<i)
    assert.equal(r.s[F.PINNED],0)
    assert.equal(r.s[F.PLAYS+i],1)
    assert.equal(r.s[F.LIGHT]-control.s[F.LIGHT],4*r.q('pieceSong',i))
    assert.equal(r.s[F.SONG]-control.s[F.SONG],r.q('pieceSong',i))
    assert.equal(r.s[F.FOOD],control.s[F.FOOD])
    const second=clone(r)
    assert(second.do('pin',i+1))
    const result=ping(second,n).find(e=>e[0]===E.performed)
    assert(result)
    assert.equal(result[3]+result[4],0)
    assert.equal(second.s[F.PLAYS+i],2)
    assert(second.q('valid'))
    assert(second.do('refund',-1))
    assert.equal(finished(clone(second)),1)
  })
}
test('An earlier reef can follow every page without waiting for the ending',()=>{
  for(let i=0;i<10;i++){
    const r=at('dive'+(1+Math.floor(i/2)))
    if(i===1){
      // Make the center a fan, give every other coral the bell's voice.
      for(const j of ids(r))r.do('change',j,j?0:1)
    }
    if(i>=8){
      // Treasury is earned by ordinary waves before the last dive.
      for(let minute=0;minute<60&&r.s[F.LIGHT]<1200000;minute++)r.step(1200)
      buy(r,1,11)
      if(i===9)for(let j=0;j<r.s[F.SIZE];j++)assert(r.do('pitch',j,3))
    }
    assert(r.do('pin',i+1))
    const root=firstVoice(checkPreview(r,i))
    assert(root>=0,pieces[i].title)
    const result=ping(r,root,10)
    assert(result.some(e=>e[0]===E.performed))
    assert.equal(finished(r),1)
  }
})
test('Only a direct strike earns the pinned performance, across reloads',()=>{
  const r=at('complete')
  assert(r.do('pin',1))
  gather(r,1800)
  assert.equal(r.s[F.PERFORMED],0)
  const next=clone(r)
  assert.equal(next.s[F.PINNED],1)
  assert.equal(next.do('pin',13),0)
  assert.equal(next.audition(3,19),0)
  assert.equal(next.audition(-1),0)
  assert.equal(next.q('pieceSong',99),0)
  assert(next.do('pin',0))
})
