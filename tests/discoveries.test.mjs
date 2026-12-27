// Behavioral probes for all eight branches. Tests register against the
// catalog ordinal so an omitted discovery or a duplicated probe fails CI.
import test from 'node:test'
import assert from 'node:assert/strict'
import {F,E,fin,polyp} from '../play/core.js'
import {branches} from '../play/atlas.js'
import {at,gather} from './fixtures.mjs'
import {base,level,compare,clone,buy,ids,dist,route,length,ping,hits,waves,hand,sync,
  sing,fillChorus,newGuest,move} from './probes.mjs'
import {plantNext} from './voyage.mjs'

const seen=new Set()
function check(branch,rank,run) {
  const label=branches[branch].name+' '+rank+' · '+branches[branch].items[rank-1][0]
  assert(!seen.has(label))
  seen.add(label)
  test(label,run)
}
const twice=(a,b)=>assert(b>=a*2-1 && b<=a*2+1,a+' → '+b)
const second=(r,i=0)=>hits(ping(r,i,15))[1]
const fire=(r,n=0)=>waves(ping(r,n))[0]
const count=(r,id)=>r.s[id]
const countArms=(r,n=0)=>route(r,n).filter(node=>node.parent===0).length
const add=(r,t=0)=>{assert(plantNext(r,t));return r.s[F.SIZE]-1}
function change(r,i,t){if(r.coral(i).t!==t)assert(r.do('change',i,t))}
function advanceUntil(r,event,steps=3000){
  gather(r)
  for(let i=0;i<steps;i++){
    const e=gather(r,1).find(event)
    if(e)return e
  }
  assert.fail('Expected event did not occur within '+steps+' ticks')
}

check(0,1,()=>{
  const [a,b]=compare(0,1,()=>{},'stage1')
  const target=ids(a).find(i=>a.q('habitat',i)!==1 && a.q('habitat',i)!==a.s[F.CURRENT])
  assert.equal(hand(b,target)-hand(a,target),3)
})
check(0,2,()=>{
  const [a,b]=compare(0,2)
  for(const r of [a,b]){ping(r);r.step(21)}
  assert.equal(a.q('timing'),0);assert.equal(b.q('timing'),1)
  assert.equal(b.q('window')-a.q('window'),3)
})
check(0,3,()=>{
  const [a,b]=compare(0,3)
  const values=[a,b].map(r=>{ping(r);return sync(r,1).find(e=>e[0]===E.tap)[3]})
  twice(...values)
})
check(0,4,()=>{
  const r=level(0,4)
  ping(r)
  for(let i=0;i<3;i++)sync(r)
  const before=r.s[F.STREAK]
  assert.equal(r.s[F.BREATH],1)
  r.step(160);ping(r)
  assert.equal(r.s[F.BREATH],0);assert.equal(r.s[F.STREAK],before)
  r.step(160);ping(r)
  assert.equal(r.s[F.STREAK],0)
})
check(0,5,()=>{
  const data=compare(0,5).map(r=>{
    ping(r)
    const event=sync(r).find(e=>e[0]===E.tap)
    assert.equal(event[2],2)
    return [event[3],r.s[F.FOOD]]
  })
  assert.deepEqual(data[1].map((v,i)=>v-data[0][i]),[10,4])
})
check(0,6,()=>{
  const [a,b]=compare(0,6)
  const n=route(a)[1].n
  for(const r of [a,b]){ping(r);r.step(17)}
  assert.equal(a.q('timing',n),0)
  assert.equal(b.q('timing',n),1)
  const old=b.s[F.CATCHES];ping(b,n)
  assert.equal(b.s[F.CATCHES],old+1)
})
check(0,7,()=>{
  const [a,b]=compare(0,7)
  for(const [i,r] of [a,b].entries()){
    ping(r)
    for(let j=0;j<3;j++){
      const parts=waves(sync(r),5)
      assert.equal(parts.length,i===1&&r.s[F.SYNCS]%3===0?1:0)
    }
  }
})
check(0,8,()=>{
  for(const [i,r] of compare(0,8,add,'stage5').entries()){
    const before=r.s[F.FEEDS]
    ping(r)
    for(let j=0;j<5;j++)sync(r)
    assert.equal(r.s[F.FEEDS]-before,i)
  }
})
check(0,9,()=>{
  const power=compare(0,9).map(r=>{
    ping(r);let value
    for(let i=0;i<13;i++)value=waves(sync(r))[0][4]
    return value
  })
  assert.deepEqual(power,[125,160])
})
check(0,10,()=>{
  const power=compare(0,10).map(r=>{ping(r,0);return waves(sync(r,1))[0][4]})
  assert.equal(power[1],power[0]+Math.floor(power[0]/2))
})
check(0,11,()=>{
  for(const [i,r] of compare(0,11).entries()){
    ping(r);sync(r)
    r.step(180)
    const miss=ids(r).find(n=>r.q('timing',n)===0)
    assert.notEqual(miss,undefined)
    assert.equal(waves(ping(r,miss),5).length,i)
  }
})
check(0,12,()=>{
  const [a,b]=compare(0,12)
  for(const r of [a,b]){ping(r);r.step(34)}
  assert.equal(length(a),3)
  assert(length(b)>3)
  assert.equal(fire(b)[3],lengthAfterPerfect(b))
  function lengthAfterPerfect(r){
    r.step(34)
    return length(r)
  }
})

check(1,1,()=>assert.deepEqual(compare(1,1).map(r=>r.q('reach',0)),[260,310]))
check(1,2,()=>assert.deepEqual(compare(1,2).map(r=>fire(r)[3]),[3,5]))
check(1,3,()=>{
  const [a,b]=compare(1,3)
  assert(dist(a,0,route(a)[1].n)<170)
  assert.equal(second(b)[2]-second(a)[2],3)
})
check(1,4,()=>{
  const [a,b]=compare(1,4)
  const n=ids(a).find(n=>route(a,n).some(({n:id,parent},j,nodes)=>parent>=0 && dist(a,id,nodes[parent].n)>210))
  const path=route(a,n)
  const link=path.find(({n:id,parent})=>parent>=0 && dist(a,id,path[parent].n)>210)
  const food=r=>hits(ping(r,n,link.delay+1)).find(h=>h[1]===link.n)[3]
  assert.equal(food(b)-food(a),4)
})
check(1,5,()=>assert.deepEqual(compare(1,5).map(r=>fire(r)[3]),[5,8]))
check(1,6,()=>{
  const [a,b]=compare(1,6)
  const n=ids(a).find(i=>a.q('habitat',i)!==a.q('habitat',route(a,i)[1].n))
  assert.notEqual(n,undefined)
  assert(second(b,n)[2]>second(a,n)[2])
})
check(1,7,()=>{
  const [a,b]=compare(1,7)
  const n=ids(a).find(i=>length(a,i)<8)
  assert.notEqual(n,undefined)
  const amount=r=>hits(ping(r,n,130)).at(-1)[3]
  assert.equal(amount(b)-amount(a),2*(8-length(a,n)))
})
check(1,8,()=>{
  const [a,b]=compare(1,8)
  const i=ids(a).find(i=>length(a,i)<length(b,i))
  assert.notEqual(i,undefined)
  const links=route(b,i),hops=links.slice(1).map(x=>dist(b,x.n,links[x.parent].n))
  assert.equal(hops.filter(d=>d>310).length,1)
  assert(Math.max(...hops)<=465)
})
check(1,9,()=>{
  const [a,b]=compare(1,9,r=>buy(r,7,1))
  const n=ids(b).find(i=>b.route(b.coral(i)).zones===7)
  assert.notEqual(n,undefined)
  for(const r of [a,b])ping(r,n)
  assert.equal(b.s[F.SONG]-a.s[F.SONG],25)
  assert.equal(b.s[F.BLOOM]-a.s[F.BLOOM],1)
})
check(1,10,()=>assert.deepEqual(compare(1,10).map(r=>countArms(r)),[1,2]))
check(1,11,()=>assert.deepEqual(compare(1,11).map(r=>fire(r)[3]),[8,18]))
check(1,12,()=>{
  const [a,b]=compare(1,12)
  const n=ids(b).find(i=>dist(b,i,route(b,i).at(-1).n)<310)
  const last=r=>hits(ping(r,n,200)).at(-1)[2]
  twice(last(a),last(b))
})

check(2,1,()=>{
  const [a,b]=compare(2,1)
  assert.equal(a.do('change',0,1),0)
  assert(b.do('change',0,1))
  assert.equal(route(b)[1].delay-route(a)[1].delay,10)
  assert(hits(ping(b,0,24))[1][2]>second(a)[2])
})
check(2,2,()=>{
  const [a,b]=compare(2,2)
  assert.equal(a.do('change',0,2),0)
  change(b,0,2)
  assert.equal(countArms(b),2)
})
check(2,3,()=>{
  const r=level(2,3)
  change(r,0,3)
  const hitsHere=hits(ping(r,0,37)).filter(e=>e[1]===0)
  assert.equal(hitsHere.length,2)
  assert.equal(hitsHere[1][6]-hitsHere[0][6],24)
  assert.equal(hitsHere[1][2],Math.floor(hitsHere[0][2]/2))
})
check(2,4,()=>{
  const r=level(2,4)
  const n=ids(r).find(i=>r.q('habitat',route(r,i)[1].n)===r.q('habitat',i) &&
    ids(r).some(j=>dist(r,j,i)<=385 && r.q('habitat',j)!==r.q('habitat',i)))
  const before=r.q('reach',n)
  change(r,n,4)
  assert.equal(r.q('reach',n),before+125)
  assert.notEqual(r.q('habitat',route(r,n)[1].n),r.q('habitat',n))
})
check(2,5,()=>{
  const r=level(2,5)
  for(let k=0;k<r.s[F.SHOAL];k++)assert(buy(r,4,2).do('assign',k,1,14))
  change(r,9,5)
  assert(dist(r,9,14)>r.q('reach',9))
  assert.equal(route(r,9)[1].n,14)
})
check(2,6,()=>{
  const [a,b]=compare(2,6,r=>change(r,0,1))
  const boosted=r=>hits(ping(r,0,27))[1][2]
  assert(boosted(b)>boosted(a))
})
check(2,7,()=>{
  const [a,b]=compare(2,7,r=>{buy(r,1,2);change(r,0,2)})
  assert.deepEqual([countArms(a),countArms(b)],[2,3])
})
check(2,8,()=>{
  const r=level(2,8)
  change(r,0,3)
  const t=r.s[F.CLOCK]
  assert.deepEqual(hits(ping(r,0,37)).filter(e=>e[1]===0).map(e=>e[6]-t),[0,24,36])
})
check(2,9,()=>{
  const [a,b]=compare(2,9,r=>change(r,0,4))
  // Kelp actively prefers another habitat. Its recipient and nearest
  // neighbor need not be the same flower.
  const near=ids(a).find(n=>n!==0&&dist(a,0,n)<180)
  assert.notEqual(near,undefined)
  for(const i of [0,near])assert.equal(b.q('reach',i)-a.q('reach',i),65)
})
check(2,10,()=>{
  const [a,b]=compare(2,10)
  const n=ids(a).find(i=>ids(a).filter(j=>i!==j&&dist(a,i,j)<175).length>=2)
  assert(hand(b,n)>2.75*hand(a,n))
})
check(2,11,()=>{
  const [a,b]=compare(2,11,r=>{change(r,0,1);change(r,route(r)[1].n,3)})
  assert(hand(b)>hand(a))
})
check(2,12,()=>{
  const r=level(2,12)
  for(let i=0;i<6;i++)change(r,i,i)
  for(let i=0;i<6;i++){
    const echoes=waves(ping(r),5)
    assert.equal(echoes.length,r.s[F.TAPS]%6===0?6:0)
    r.step(34)
  }
})

check(3,1,()=>assert.deepEqual(compare(3,1,()=>{},'stage1').map(r=>r.q('meal',add(r))),[16,12]))
check(3,2,()=>{
  const r=level(3,2,'stage1')
  const before=r.s[F.FEEDS]
  assert(r.q('automation',0))
  assert(r.do('auto',0));r.step(24)
  assert.equal(r.s[F.FEEDS],before+1)
  assert.equal(r.s[F.FEED_TICK],280)
  assert(r.s[F.FOOD]>=r.q('reserve'))
  assert(r.do('auto',0));r.step(280)
  assert.equal(r.s[F.FEEDS],before+1)
})
check(3,3,()=>{
  const [a,b]=compare(3,3,()=>{},'stage2')
  assert.equal(a.do('feed',0),0)
  assert(b.do('feed',0));assert.equal(b.coral(0).level,4)
})
check(3,4,()=>{
  const [a,b]=compare(3,4,r=>buy(r,2,2),'stage2')
  assert.equal(a.do('graft',0,2),0)
  change(b,0,1);assert(b.do('graft',0,2))
  assert.equal(countArms(b),2)
  assert(route(b)[1].delay>=17)
  assert.equal(b.q('hybrids'),1)
  assert(b.do('graft',0,-1))
  assert.equal(countArms(b),1)
})
check(3,5,()=>{
  const [a,b]=compare(3,5)
  assert(hand(a)<hand(b))
  assert.equal(hand(clone(a),14),hand(clone(b),14))
})
check(3,6,()=>{
  const r=level(3,6,'stage2')
  const before=r.s[F.SIZE]
  assert(r.do('auto',1))
  r.step(24)
  assert.equal(r.s[F.SIZE],before+1)
  assert.equal(r.coral(before).t,0)
  assert(r.do('auto',1));r.step(280)
  assert.equal(r.s[F.SIZE],before+1)
})
check(3,7,()=>{
  const [a,b]=compare(3,7,()=>{},'stage3')
  assert.equal(a.q('growth'),4);assert.equal(b.q('growth'),5)
  assert(b.do('feed',0));assert.equal(b.coral(0).level,5)
})
check(3,8,()=>{
  const [a,b]=compare(3,8,r=>{buy(r,2,1);assert(r.do('graft',0,1))})
  assert(hand(b)>hand(a))
})
check(3,9,()=>assert.deepEqual(compare(3,9,()=>{},'stage5').map(r=>r.coral(add(r)).level),[1,2]))
check(3,10,()=>{
  const [a,b]=compare(3,10,()=>{},'stage5')
  for(const r of [a,b]){add(r);assert(r.do('auto',0));r.step(24)}
  assert.deepEqual([a.s[F.FEED_TICK],b.s[F.FEED_TICK]],[280,120])
  a.step(120);b.step(120)
  assert.equal(b.s[F.FEEDS]-a.s[F.FEEDS],1)
})
check(3,11,()=>{
  const [a,b]=compare(3,11,()=>{},'stage6')
  assert.equal(a.q('growth'),5);assert(b.do('feed',0))
  assert.equal(b.coral(0).level,6)
})
check(3,12,()=>{
  const r=level(3,12)
  buy(r,2,5)
  assert(r.do('auto',2));r.step(24)
  assert(r.coral(0).mate>0)
  const initial=r.coral(0)
  r.step(120)
  assert.deepEqual(initial,r.coral(0))
  assert(r.coral(1).mate>0)
})

check(4,1,()=>{
  const [a,b]=compare(4,1)
  for(let i=0;i<8;i++)assert.equal(a.q('period',i)-b.q('period',i),50)
  b.step(b.s[fin(0)+F.CYCLE])
  assert.equal(b.s[fin(0)+F.CYCLE],150)
})
check(4,2,()=>{
  const [a,b]=compare(4,2)
  assert.equal(a.do('assign',0,1,5),0)
  assert(b.do('assign',0,1,5))
  b.step(800);assert.equal(b.s[fin(0)+F.HOST],5)
  assert(b.do('assign',0,0));b.step(b.q('period',0))
  assert.notEqual(b.s[fin(0)+F.HOST],5)
})
const schoolCapacity=(rank,a,b)=>{
  const [old,next]=compare(4,rank)
  for(const r of [old,next])r.step(8)
  assert.deepEqual([old.q('nests'),next.q('nests')],[a,b])
  assert.deepEqual([old.s[F.SHOAL],next.s[F.SHOAL]],[a,b])
}
check(4,3,()=>schoolCapacity(3,2,4))
check(4,4,()=>{
  const r=level(4,4)
  const trips=gather(r,500).filter(e=>e[0]===E.swim)
  assert(trips.length>4)
  for(const [,,from,to] of trips)assert.notEqual(r.q('habitat',from),r.q('habitat',to))
})
check(4,5,()=>{
  const [a,b]=compare(4,5)
  const dt=Math.min(...Array.from({length:a.s[F.SHOAL]},(_,i)=>a.s[fin(i)+F.CYCLE]))
  for(const r of [a,b])r.step(dt)
  const trips=gather(b).filter(e=>e[0]===E.swim)
  assert(trips.length)
  assert.equal(b.s[F.EARNED]-a.s[F.EARNED],16*trips.length)
  assert.equal(b.s[F.FOOD]-a.s[F.FOOD],6*trips.length)
})
check(4,6,()=>{
  const r=level(4,6)
  assert(r.do('assign',1,2))
  ping(r,14);r.step(r.s[fin(1)+F.CYCLE])
  assert.equal(r.s[fin(1)+F.HOST],14)
  ping(r,8);r.step(r.s[fin(1)+F.CYCLE])
  assert.equal(r.s[fin(1)+F.HOST],8)
})
check(4,7,()=>schoolCapacity(7,4,6))
check(4,8,()=>{
  const r=level(4,8,'stage3')
  const x=add(r),y=add(r)
  const k=fin(0)
  for(let i=1;i<r.s[F.SHOAL];i++)assert(r.do('assign',i,1,0))
  assert(r.do('assign',0,2))
  const start=r.s[F.FEEDS]
  for(let j=0;j<4;j++){
    ping(r,j%2?x:y)
    r.step(r.s[k+F.CYCLE])
  }
  assert.equal(r.s[F.FEEDS]-start,1)
  assert.equal(r.coral(x).level+r.coral(y).level,3)
})
check(4,9,()=>{
  const [a,b]=compare(4,9)
  const power=r=>{
    const dt=Math.min(...Array.from({length:r.s[F.SHOAL]},(_,i)=>r.s[fin(i)+F.CYCLE]))
    r.step(dt-10)
    ping(r)
    return waves(gather(r,12),2)[0][4]
  }
  twice(power(a),power(b))
})
check(4,10,()=>schoolCapacity(10,6,8))
check(4,11,()=>{
  const r=level(4,11)
  const events=gather(r,460)
  const trips=events.filter(e=>e[0]===E.swim)
  assert(trips.length>8)
  assert.equal(waves(events,2).filter(e=>e[5]===29).length,trips.length)
})
check(4,12,()=>{
  const [a,b]=compare(4,12)
  const dt=Math.min(...Array.from({length:a.s[F.SHOAL]},(_,i)=>a.s[fin(i)+F.CYCLE]))
  a.step(dt);b.step(dt)
  const moves=gather(b).filter(e=>e[0]===E.swim)
  const n=ids(a).find(i=>i<8 && !moves.some(m=>m[1]===i) && a.s[fin(i)+F.CYCLE]>40 && a.s[fin(i)+F.CYCLE]!==b.s[fin(i)+F.CYCLE])
  assert.notEqual(n,undefined)
  assert(moves.length>0)
  assert.equal(a.s[fin(n)+F.CYCLE]-b.s[fin(n)+F.CYCLE],7*moves.length)
})

check(5,1,()=>{
  const [a,b]=compare(5,1)
  const n=ids(a).find(i=>a.q('habitat',i)===a.s[F.CURRENT])
  assert(hand(b,n)>hand(a,n))
  const outside=ids(a).find(i=>a.q('habitat',i)!==a.s[F.CURRENT])
  assert.equal(hand(clone(a),outside),hand(clone(b),outside))
})
check(5,2,()=>{
  const [a,b]=compare(5,2)
  assert.equal(a.q('cap'),7200);assert.equal(b.q('cap'),14400)
  assert.equal(b.q('nightLight'),Math.floor(a.q('nightLight')*1.5))
})
check(5,3,()=>{
  const r=level(5,3)
  const from=r.s[F.CURRENT],to=(from+1)%3
  assert(r.do('tide',to));assert.equal(r.s[F.CURRENT],to)
  assert.equal(r.do('tide',from),0)
  r.step(239);assert.equal(r.do('tide',from),0)
  r.step(1);assert(r.do('tide',from))
})
check(5,4,()=>{
  const r=level(5,4),s=r.s,before=r.snapshot()
  assert(r.do('tide',(s[F.CURRENT]+1)%3))
  assert.equal(s[F.LIGHT]-before[F.LIGHT],s[F.SIZE]*15)
  assert.equal(s[F.FOOD]-before[F.FOOD],s[F.SIZE]*5)
})
check(5,5,()=>{
  const r=level(5,5)
  assert(r.do('auto',6))
  const rain=waves(gather(r,625),4)
  assert(rain.length>=2)
  assert.equal(rain[1][6]-rain[0][6],280)
})
check(5,6,()=>{
  const [a,b]=compare(5,6)
  for(const n of ids(a)){
    const diff=b.q('habitat',n)===b.s[F.CURRENT]?65:0
    assert.equal(b.q('reach',n)-a.q('reach',n),diff)
  }
})
check(5,7,()=>{
  const r=level(5,7)
  assert(r.do('hold'))
  const now=r.s[F.CHANGE]
  r.step(810)
  assert.equal(r.s[F.CHANGE],now)
  assert(r.do('hold'));r.step(1);assert.equal(r.s[F.CHANGE],now-1)
})
check(5,8,()=>{
  const [a,b]=compare(5,8)
  const to=(a.s[F.CURRENT]+1)%3
  for(const r of [a,b])assert(r.do('tide',to))
  assert.deepEqual([a.s[F.CHANGE],b.s[F.CHANGE]],[700,400])
  a.step(400);b.step(400)
  assert.deepEqual([a.s[F.CURRENT],b.s[F.CURRENT]],[to,(to+1)%3])
})
check(5,9,()=>{
  const [a,b]=compare(5,9)
  assert.equal(b.q('cap'),28800)
  assert.equal(b.q('nightLight'),Math.floor(a.q('nightLight')*1.5))
})
check(5,10,()=>{
  const r=level(5,10)
  assert(r.do('auto',6))
  const rain=waves(gather(r,285),4)
  assert.equal(rain.filter(e=>e[6]===rain[0][6]).length,3)
})
check(5,11,()=>{
  const [a,b]=compare(5,11)
  for(const r of [a,b]){assert(r.do('hold'));r.step(100)}
  assert.equal(b.s[F.SONG]-a.s[F.SONG],b.s[F.SIZE]*2)
})
check(5,12,()=>{
  const r=level(5,12)
  assert(r.do('tide',(r.s[F.CURRENT]+1)%3))
  for(const n of ids(r))assert.equal(r.q('reach',n),325)
  r.step(159);assert.equal(r.s[F.SHORE],1)
  r.step(1)
  for(const n of ids(r))assert.equal(r.q('reach',n),r.q('habitat',n)===r.s[F.CURRENT]?325:260)
})

function welcome(r,id){
  for(let i=0;i<8;i++){
    if(r.q('visiting') && r.s[F.FRIEND]>=8 && !r.s[F.VISITOR])assert(r.do('invite'))
    const found=newGuest(r)
    assert(r.do('greet'))
    if(found===id){assert(r.q('blessed',id));return}
  }
  assert.fail('Could not find guest '+id)
}
check(6,1,()=>{
  const [a,b]=compare(6,1)
  twice(a.q('star'),b.q('star'))
  for(const r of [a,b]){r.step(r.s[F.NEXT_STAR]);assert(r.do('star'))}
  assert.deepEqual([a.s[F.NEXT_STAR],b.s[F.NEXT_STAR]],[700,460])
})
check(6,2,()=>{
  const r=level(6,2)
  if(r.s[F.VISITOR])assert(r.do('greet'))
  assert.equal(r.s[F.WAIT],1)
  r.step(1);assert.equal(r.s[F.VISITOR],1)
  assert.equal(r.s[F.WAIT],840)
})
check(6,3,()=>{
  const r=level(6,3)
  if(!r.s[F.STAR])r.step(r.s[F.NEXT_STAR])
  const n=r.s[F.PEARLS]
  assert(r.do('auto',4));r.step(Math.max(1,r.s[F.STAR_TIME]-60))
  assert.equal(r.s[F.PEARLS],n+1);assert.equal(r.s[F.STAR],0)
})
check(6,4,()=>{
  const r=level(6,4)
  const value=r.q('reach',0)
  welcome(r,2)
  assert.equal(r.q('reach',0),value+110)
})
check(6,5,()=>{
  const r=level(6,5,'stage2')
  const value=r.q('meal',3)
  assert(value>0)
  welcome(r,3)
  assert.equal(r.q('meal',3),Math.floor(value/2))
})
check(6,6,()=>{
  const [a,b]=compare(6,6)
  for(const r of [a,b]){newGuest(r);assert(r.do('greet'))}
  assert.deepEqual([a.s[F.BLESS_TIME],b.s[F.BLESS_TIME]],[500,900])
})
check(6,7,()=>{
  const r=level(6,7)
  welcome(r,4)
  for(let i=0;i<4;i++){
    const extra=waves(ping(r),5)
    assert.equal(extra.length,r.s[F.TAPS]%4===0?1:0)
    r.step(34)
  }
})
check(6,8,()=>{
  const r=level(6,8)
  if(r.s[F.VISITOR])assert(r.do('greet'))
  const before=r.s[F.FOOD]
  assert(r.do('invite'));assert(r.s[F.VISITOR])
  assert.equal(r.do('invite'),0)
  assert.equal(r.s[F.FOOD],before-35)
})
check(6,9,()=>{
  const gift=r=>{
    newGuest(r)
    const before=r.s[F.EARNED]
    assert(r.do('greet'))
    return r.s[F.EARNED]-before
  }
  const [a,b]=compare(6,9)
  assert.equal(gift(b)-gift(a),b.s[F.SHOAL]*30)
})
check(6,10,()=>{
  const r=level(6,10)
  newGuest(r)
  const n=r.s[F.GUESTS]
  assert(r.do('auto',5))
  r.step(Math.max(1,r.s[F.INVITE]-410))
  assert.equal(r.s[F.GUESTS],n+1)
  assert(!r.s[F.VISITOR]);assert(r.s[F.FOOD]>=r.q('reserve'))
})
check(6,11,()=>{
  const r=level(6,11)
  welcome(r,5)
  // The pilot changes only light. A neighboring branch without the
  // blessing at the same tide provides the comparison.
  const plain=base()
  assert(plain.do('tide',r.s[F.CURRENT])===0)
  assert.equal(plain.s[F.CURRENT],r.s[F.CURRENT])
  twice(hand(plain),hand(r))
})
check(6,12,()=>{
  const r=level(6,12)
  newGuest(r);assert(r.do('greet'))
  for(let i=1;i<=5;i++)assert(r.q('blessed',i))
  r.step(900);for(let i=1;i<=5;i++)assert(!r.q('blessed',i))
})

check(7,1,()=>{
  const r=level(7,1)
  assert.equal(r.do('chorus'),0)
  assert.equal(waves(sing(r),3).length,2)
  assert.equal(r.s[F.BLOOM],0)
})
check(7,2,()=>{
  const [a,b]=compare(7,2)
  const dt=500
  a.step(dt);b.step(dt)
  assert.equal(a.s[F.BLOOM],5)
  assert.equal(b.s[F.BLOOM],6)
})
check(7,3,()=>assert.equal(waves(sing(level(7,3)),3).length,3))
check(7,4,()=>{
  const [a,b]=compare(7,4)
  assert.equal(a.do('pitch',0,5),0)
  for(let v=1;v<=10;v++){assert(b.do('pitch',0,v));assert.equal(b.q('note',0),v-1)}
  assert(b.do('pitch',0,0));assert.equal(b.q('note',0),a.q('note',0))
})
check(7,5,()=>{
  const [a,b]=compare(7,5)
  sing(a);sing(b)
  assert.equal(b.s[F.SONG]-a.s[F.SONG],12*b.s[F.SIZE])
})
check(7,6,()=>{
  const r=level(7,6)
  fillChorus(r)
  const n=r.s[F.BURSTS]
  assert(r.do('auto',3));r.step(1)
  assert.equal(r.s[F.BURSTS],n+1);assert.equal(r.s[F.BLOOM],0)
})
check(7,7,()=>{
  const [a,b]=compare(7,7)
  const early=hits(sing(a),3),late=hits(sing(b),3)
  assert.equal(b.s[F.FLOW],180)
  assert(late[0][2]>early[0][2])
  b.step(180)
  assert.equal(b.s[F.FLOW],0)
})
check(7,8,()=>{
  const r=level(7,8)
  const first=sing(r)
  const delay=waves(first,3).map(e=>e[5])
  assert.deepEqual(delay,[0,33,0,33,0,33])
  const when=r.s[F.CLOCK]+34
  assert(hits(gather(r,34),3).filter(e=>e[6]===when).length>=3)
})
check(7,9,()=>{
  const r=level(7,9)
  buy(r,3,2)
  fillChorus(r)
  const remaining=r.s[F.FEED_TICK]
  assert(remaining>100)
  assert(r.do('chorus'))
  assert.equal(r.s[F.FEED_TICK],remaining-100)
})
check(7,10,()=>{
  const r=level(7,10)
  fillChorus(r)
  if(r.s[F.VISITOR])assert(r.do('greet'))
  assert(r.do('chorus'));assert(r.s[F.VISITOR]>0)
})
check(7,11,()=>{
  // Isolate the quietest western soloist well beyond normal range.
  const [a,b]=compare(7,11,r=>{
    const members=ids(r).filter(i=>r.q('habitat',i)===0)
    members.sort((i,j)=>r.s[polyp(i)+F.PLAYED]-r.s[polyp(j)+F.PLAYED])
    const lead=members[0]
    for(const n of members){
      if(n===lead||Math.hypot(r.coral(n).x,r.coral(n).y)>267)continue
      let ready=false
      for(let y=520;y>=0&&!ready;y-=18)
        for(let x=900;x>275&&!ready;x-=18)ready=!!r.do('move',n,x,y)
      assert(ready)
    }
    move(r,lead,0,0)
    assert.equal(length(r,lead),1)
  })
  assert(waves(sing(a),3).some(e=>e[3]===1))
  assert(waves(sing(b),3).every(e=>e[3]===3))
})
check(7,12,()=>{
  const r=base('stage5')
  buy(r,5,9)
  r.rest(r.q('cap'))
  buy(r,7,12)
  const index=add(r)
  const growth=r.coral(index).level
  sing(r)
  assert.equal(r.coral(index).level,growth+1)
})

test('every named discovery has exactly one behavioral probe',()=>{
  assert.equal(seen.size,96)
  assert.equal(branches.reduce((n,b)=>n+b.items.length,0),seen.size)
})
