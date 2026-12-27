// Non-privileged strategy players. The public ABI is the only writer.
// Deployments contain no fast-forward mode or hidden menu.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { Reef,F } from '../play/core.js'

export const mod = new WebAssembly.Module(readFileSync(new URL('../play/game.wasm',import.meta.url)))
export const profiles = {
  paths:{order:[1,2,7,0,4,3,6,5], pace:52, alternating:true},
  nursery:{order:[3,0,2,6,1,4,7,5], pace:84, relax:true},
  school:{order:[4,5,3,6,7,1,2,0], pace:260, relax:true},
  virtuoso:{order:[0,1,4,2,3,7,5,6], pace:34, alternating:true, optimal:true}
}
export function plantNext(r,t=0) {
  const p = r.suggest()
  return p && r.do('plant', p.x, p.y, t)
}
export function call(r) {
  assert.equal(r.do('call'),1)
  const notes = []
  const s = r.s
  for (let i=0;i<9;i++) {
    const n=s[F.MELODY+i]
    notes.push(n)
    assert.equal(r.do('ping', n),1)
    r.step(Math.max(27,s[F.SILENCE]+5))
  }
  assert.equal(r.s[F.DEPTH],7)
  assert.equal(new Set(notes).size,3)
  return notes
}
export function journey(profile='paths', {onStage, onTick, onReady, end=8, completion=false, max=14400, module=mod}={}) {
  const r = new Reef(module), s=r.s, p=profiles[profile]
  const moments = [], milestones={}, bought=new Set()
  function mark(k) { milestones[k] ??= Math.round(s[F.CLOCK]/20*10)/10 }
  const d = (name,...args)=>r.do(name,...args)
  const snap = ()=> {
    moments.push({stage:s[F.DEPTH],at:+(s[F.CLOCK]/1200).toFixed(2), bought:r.q('ranks'),area:s[F.SIZE],school:s[F.SHOAL],chain:s[F.BEST],light:s[F.LIGHT],earn:s[F.EARNED],food:s[F.FOOD],song:s[F.SONG],pressed:s[F.TAPS],hybrids:r.q('hybrids')})
    onStage?.(r,moments.at(-1))
  }
  const step = p.optimal?17:10
  let nextTap=40, nextJob=100, n=0, ticks=0, ending
  if(p.relax) d('relax',1)
  r.step(28)
  assert(plantNext(r))
  snap()
  while(s[F.CLOCK]<max*20) {
    let depth=s[F.DEPTH]
    if(depth===6){
      ending=call(r);mark('return');snap()
      if(end===7) break
      nextTap=s[F.CLOCK]+48
      continue
    }
    if(s[F.CLOCK]>=nextTap) {
      const i = p.alternating ? n%s[F.SIZE] : Math.floor(n/4)%s[F.SIZE]
      d('ping',i)
      nextTap=s[F.CLOCK]+(s[F.SHOAL]?p.pace:36)
      if(s[F.SHOAL]) mark('hatch')
      n++
    }
    if(s[F.CLOCK]>=nextJob) {
      // One management action per decision. This allows time to shop or read.
      let done=0
      if(r.q('ready')) {
        onReady?.(r)
        d('dive');snap()
        if (s[F.DEPTH]===7) {
          mark('variation')
          if (!completion || r.q('ranks')===96) break
        } else if(s[F.DEPTH]===end) break
        nextJob=s[F.CLOCK]+130
        continue
      }
      if (s[F.VISITOR] && d('greet')) { done=1;mark('visitor') }
      if(!done && s[F.VOICE]>=6 && !(s[F.AUTO]&8)) done=d('auto',3)
      if (!done && s[F.BLOOM]===6 && (s[F.BURSTS]===0 || ticks%3===0) && d('chorus')) { done=1;mark('burst') }
      if (!done && s[F.SIZE]<r.q('beds') && s[F.FOOD]>=r.q('seed')) {
        done=plantNext(r,s[F.SIZE]%(Math.min(5,s[F.GARDEN])+1))
      }
      if (!done) {
        const options = p.order.map((b,index)=>({b,index,rank:s[F.TALENT+b]+1}))
        // Anticipate two practical route goals. Prioritize chain length and Chorus.
        for(const o of options){
          o.score=o.rank*4+o.index*1.4
          if(depth>=1 && o.b===1 && o.rank<=2) o.score=-10
          if(depth>=3 && o.b===7 && o.rank===1) o.score=-9
        }
        for(const {b,rank} of options.sort((a,b)=>a.score-b.score)) {
          if (rank<=12 && d('buy',b)) {
            mark('purchase')
            if (b===3 && rank===2) mark('nurse')
            bought.add(b+'-'+rank)
            done=1;break
          }
        }
      }
      if (!done && s[F.STAR]) done=d('star')
      if (!done && r.q('smallest')>=0) done=d('feed',r.q('smallest'))
      if (!done && s[F.NEST]>=4 && s[F.GARDEN]) {
        for (let i=0;i<s[F.SIZE];i++) {
          const v=r.coral(i)
          if(v.level>=3 && !v.mate && d('graft',i,(v.t+1+i%Math.min(5,s[F.GARDEN]))%(Math.min(5,s[F.GARDEN])+1))) {
            done=1; break
          }
        }
      }
      if(!done && s[F.VOICE]>=6 && !(s[F.AUTO]&8)) done=d('auto',3)
      if(!done && s[F.SIZE]>=3 && s[F.GARDEN]>0) {
        const idx = (ticks*3+n)%s[F.SIZE]
        const t = (idx+1)%(1+Math.min(5,s[F.GARDEN]))
        if (r.coral(idx).t===0 && !r.coral(idx).mate) d('change',idx,t)
      }
      if(s[F.SHOAL]===8) mark('eight')
      if(r.q('ranks')===96) {
        mark('complete')
        if(completion && s[F.REPRISE]) { snap();break }
      }
      if (done && !r.q('valid')) throw Error('Invalid save at '+s[F.CLOCK])
      nextJob=s[F.CLOCK]+(p.optimal ? 34 : profile==='school' ? 150 : 80)
    }
    onTick?.(r)
    r.step(step)
    ticks++
  }
  if(s[F.CLOCK]>=max*20) {
    snap()
    throw new Error('Unfinished journey '+JSON.stringify({latest:moments.slice(-1),milestones,stats:r.snapshot().slice(0,96)}))
  }
  return {r,moments,milestones,bought,ending}
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  for(const profile of Object.keys(profiles)){
    const {moments,milestones,bought,ending}=journey(profile,{completion:true})
    console.log(profile,milestones,'Unique nodes',bought.size,'Call',ending.join('-'))
    console.table(moments)
  }
}
