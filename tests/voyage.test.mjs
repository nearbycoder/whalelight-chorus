import assert from 'node:assert/strict'
import test from 'node:test'
import {journey,profiles,mod,plantNext,call} from './voyage.mjs'
import {at,gather} from './fixtures.mjs'
import {base,buy,level,route,ping,sing,clone} from './probes.mjs'
import {F,E,Reef,fin,polyp} from '../play/core.js'
import {lineageNames,nameOfPair} from '../play/story.js'

for(const profile of Object.keys(profiles)){
  test('full progression · '+profile,()=>{
    const {r,milestones:m,bought,ending,moments}=journey(profile,{completion:true})
    assert(m.hatch<=5)
    assert(m.purchase>=10 && m.purchase<=45)
    assert(m.nurse<180)
    assert(m.return>12*60 && m.return<60*60)
    assert(m.variation>m.return)
    assert(m.complete<65*60)
    assert.equal(r.q('ranks'),96)
    assert.equal(bought.size,96)
    assert.equal(new Set(ending).size,3)
    assert.equal(r.s[F.REPRISE]>0,true)
    assert(r.s[F.RUN])
    assert.equal(r.s[F.SIZE],18)
    assert.deepEqual(moments.slice(0,8).map(m=>m.stage),[0,1,2,3,4,5,6,7])
    assert(r.q('valid'))
  })
}

test('a duet anywhere can immediately grow a linked pair and the next two suggestions extend it',()=>{
  for(let x=0;x<=900;x+=50)for(let y=0;y<=520;y+=40){
    const r=new Reef(mod)
    assert(r.do('plant',x,y,0))
    assert(r.do('ping',0))
    r.step(34)
    assert(r.do('ping',0))
    assert.equal(r.s[F.SHOAL],1)
    const p=r.suggest()
    if(x===0||x===900)assert(p.x>=150&&p.x<=750)
    const line=r.route({i:1,...p,t:0})
    assert.equal(line.nodes.length,2,'No link at '+x+', '+y)
    assert(plantNext(r))
    assert.equal(r.route(r.coral(0)).nodes.length,2)
    for(let n=2;n<4;n++){
      const proposal=r.suggest()
      assert(r.route({i:n,...proposal,t:0}).nodes.length>=2,'No neighbor at '+x+', '+y+' for coral '+n)
      for(let tries=0;r.s[F.FOOD]<r.q('seed')&&tries<25;tries++){
        r.step(F.INTERVAL)
        r.do('ping',0)
      }
      assert(plantNext(r))
    }
    assert.equal(r.q('valid'),1)
  }
})

test('all 160 mastery levels are payable, finite, refundable and remain separate from named discoveries',()=>{
  const r=at('complete'),s=r.s
  let mastered=0,waiting=0
  const star=r.q('star')
  for(let level=13;level<=32;level++)for(let b=0;b<8;b++){
    while(s[F.LIGHT]<r.q('price',b,level)){
      assert(r.step(400))
      assert(++waiting<1000,'Could not earn enough to master the branches')
    }
    const before=r.q('reach',0)
    assert(r.do('buy',b))
    if(b===1)assert.equal(r.q('reach',0),before+4)
    mastered++
    assert.equal(s[F.TALENT+b],level)
    assert.equal(r.q('ranks'),96)
    assert.equal(r.q('valid'),1)
  }
  assert.equal(mastered,160)
  assert.equal(r.q('star'),star*3)
  for(let b=0;b<8;b++)assert.equal(r.do('buy',b),0)
  const maxed=clone(r)
  const balance=s[F.LIGHT],spent=s[F.SPENT]
  assert(r.do('refund',-1))
  assert.equal(s[F.SPENT],0);assert.equal(s[F.LIGHT],balance+spent)
  assert.equal(r.q('ranks'),0)
  assert.equal(r.s[F.DEPTH],7);assert(r.q('valid'));assert(maxed.q('valid'))
  for(let b=0;b<8;b++)buy(r,b,12)
  assert.equal(r.q('ranks'),96)
})

test('the route is made of real coral positions, notes and playing history',()=>{
  const a=at('stage6'),b=clone(a)
  assert(a.do('call'))
  const notes=a.s.slice(F.MELODY,F.MELODY+9)
  assert.deepEqual([...notes],[notes[0],notes[1],notes[0],notes[3],notes[1],notes[3],notes[1],notes[3],notes[0]])
  assert.equal(a.do('ping',notes[1]),0)
  assert.equal(a.s[F.CALL_INDEX],0)
  assert(gather(a).find(e=>e[0]===E.retry))
  a.step(700)
  assert.equal(a.s[F.CALL_INDEX],0)
  assert(a.do('ping',notes[0]));assert.equal(a.do('ping',notes[1]),0)
  a.step(11);assert(a.do('ping',notes[1]))
  assert(a.s[F.SILENCE]>0)
  assert.equal(a.do('ping',notes[2]),0)
  assert.equal(a.do('buy',0),0)
  assert.equal(a.do('move',1,2,3),0)
  assert(a.do('leave'))
  assert.equal(a.s[F.DEPTH],6)
  assert(b.do('swap',notes[1],notes[3]))
  assert(b.do('pitch',notes[0],8))
  assert.equal(b.q('note',notes[0]),7)
  const changed=call(b)
  assert.notDeepEqual(changed,[...notes])
  call(a)
  const count=a.s[F.RUN]
  const second=call(a)
  assert.equal(a.s[F.RUN],count+1)
  assert.notDeepEqual(second,[...notes])
})

test('four repeatable studies and the permanent log survive homecoming, switching, and respec',()=>{
  const r=at('complete'),s=r.s
  const start=s[F.REPRISE]
  const old=s[F.BADGES]
  for(let i=0;i<4;i++){
    assert(r.do('variation',i))
    let loops=0
    while(!r.q('ready')){
      if(s[F.BLOOM]===6)r.do('chorus')
      r.do('ping',loops%s[F.SIZE])
      if(s[F.VISITOR])r.do('greet')
      r.step(34)
      assert(++loops<500)
    }
    assert(r.do('variation',(i+1)%4))
    assert(r.do('variation',i))
    assert(r.q('ready'))
    const total=s[F.LIGHT]
    assert(r.do('dive'))
    assert.equal(s[F.LIGHT],total+150000)
    assert(s[F.BADGES]&(1<<i))
    assert.equal(s[F.REPRISE],start+i+1)
    assert(!r.q('ready'))
  }
  assert.equal(s[F.BADGES],15)
  assert.equal(s[F.BADGES]&old,old)
  r.do('refund',-1)
  assert.equal(clone(r).s[F.BADGES],15)
})

test('every cross can be grown, reversed, removed and remembered',()=>{
  const r=at('complete')
  const distinct=new Set()
  for(let i=0;i<6;i++)for(let j=i+1;j<6;j++){
    const key=nameOfPair(i,j)
    assert.equal(key,nameOfPair(j,i))
    distinct.add(lineageNames[key])
    for(const [mother,other] of [[i,j],[j,i]]){
      if(r.coral(0).t!==mother)assert(r.do('change',0,mother))
      assert(r.do('graft',0,other))
      assert.equal(r.coral(0).mate,other+1)
      assert(r.s[F.LINEAGES]&(1<<key))
      assert.equal(r.do('graft',0,mother),0)
      assert(r.do('graft',0,-1))
    }
  }
  assert.equal(distinct.size,15)
  assert.equal(r.q('hybrids'),15)
  assert(r.do('refund',2));assert.equal(r.q('hybrids'),15)
  assert.equal(clone(r).q('hybrids'),15)
})

test('free transformations and failed purchases do not spend resources',()=>{
  const r=new Reef(mod)
  const start=r.snapshot()
  for(const [name,...args] of [
    ['ping',0],['plant',-1,0,0],['plant',0,521,0],['plant',0,0,1],['feed',0],
    ['graft',0,0],['buy',1],['buy',-1],['buy',8],['refund',2],['dive'],['call'],
    ['invite'],['greet'],['chorus'],['auto',0],['relax',3],['tide',2],['variation',2]
  ])assert.equal(r.do(name,...args),0,name)
  assert.deepEqual(r.snapshot(),start)
  assert(plantNext(r))
  const here=r.snapshot()
  assert.equal(r.do('plant',450,275,0),0)
  assert.equal(r.do('move',0,-1,2),0)
  assert.equal(r.do('swap',0,0),0)
  assert.deepEqual(r.snapshot(),here)
  const a=at('four')
  const funds=a.s.slice(F.LIGHT,F.EARNED+1)
  const old=a.coral(0)
  assert(a.do('swap',0,1))
  assert.equal(a.coral(1).x,old.x);assert.equal(a.coral(1).y,old.y)
  assert(a.do('move',1,144,385))
  assert.deepEqual(a.s.slice(F.LIGHT,F.EARNED+1),funds)
  const points=new Set()
  let p=a.suggest(1)
  for(let i=0;i<6;i++){points.add(p.x+','+p.y);p=a.suggest(1,p)}
  assert.equal(points.size,6)
})
test('planner predicts every queued destination and delay and stays read-only',()=>{
  for(const key of ['stage0','dulse','fan','split','stage1','stage2','stage3','stage4','stage5','stage6','complete']){
    const original=at(key)
    for(let n=0;n<original.s[F.SIZE];n++){
      const r=clone(original)
      const before=r.snapshot(),preview=r.route(r.coral(n))
      assert.deepEqual(r.snapshot(),before)
      const wave=ping(r,n).find(e=>e[0]===E.wave&&e[2]===1)
      assert(wave)
      const live=r.path(F.QUEUE+F.WAVE*wave[1])
      assert.deepEqual(live.nodes,preview.nodes)
      assert.equal(live.zones,preview.zones)
      assert.equal(new Set(live.nodes.map(v=>v.n)).size,live.nodes.length)
      for(const [i,node] of live.nodes.entries())if(i>0){
        assert(node.parent>=0&&node.parent<i)
        assert(node.delay>live.nodes[node.parent].delay)
      }
    }
  }
})
test('a stored upgrade refund can be reversed by restoring the exact pre-edit save',()=>{
  const r=at('complete')
  r.do('pitch',0,7)
  for(let j=0;j<8;j++)assert(r.do('assign',j,2,8))
  const before=r.snapshot()
  assert(r.do('refund',4));assert(r.q('valid'))
  assert.equal(r.s[F.SHOAL],2)
  assert.equal(r.s[fin(0)+F.TRACK],0)
  buy(r,4,10)
  r.step(10)
  assert.equal(r.s[F.SHOAL],8)
  for(let i=0;i<8;i++)assert.equal(r.s[fin(i)+F.TRACK],0)
  r.do('refund',7)
  assert.equal(r.s[polyp(0)+F.ATTUNE],0)
  const rewind=new Reef(mod,before)
  assert.deepEqual(rewind.snapshot(),before)
})

test('timing assistance, lockout and missed beats are generous and cost nothing',()=>{
  const r=at('four')
  ping(r)
  const fired=r.s[F.TAPS]
  for(let i=0;i<16;i++){r.step();assert.equal(r.do('ping',0),0)}
  assert.equal(r.s[F.TAPS],fired)
  r.step(1000)
  assert.equal(r.q('timing',0),0)
  assert(r.do('relax',1))
  assert.equal(r.q('timing',0),1)
  ping(r)
  assert.equal(r.s[F.STREAK],1)
  assert(r.do('relax',0));r.step(34)
  assert.equal(r.q('timing',0),2)
})

test('no actions are needed for an unlocked nursery to fill and feed an open bed',()=>{
  const r=level(3,6,'stage2')
  for(const feature of [0,1])assert(r.do('auto',feature))
  const before=r.s[F.FEEDS]
  r.step(18000)
  assert.equal(r.s[F.SIZE],r.q('beds'))
  assert(r.s[F.FEEDS]>before)
  assert(r.q('valid'))
})
