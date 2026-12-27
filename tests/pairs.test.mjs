import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {at,gather} from './fixtures.mjs'
import {F,E} from '../play/core.js'
import {branches} from '../play/atlas.js'

const read=name=>JSON.parse(readFileSync(new URL('../'+name+'.json',import.meta.url)))
const guide=read('guide-pairs'),guidebook=read('upgrades')
function active(index,reef){
  const tip=guide[index]
  assert.equal(new Set(tip.ids).size,2)
  for(const id of tip.ids){
    const node=guidebook.upgrades.find(u=>u.id===id)
    assert(node,'Missing '+id)
    const branch=branches.findIndex(b=>b.name===node.branch)
    const rank=branches[branch].items.findIndex(([name])=>name===node.name)+1
    assert(rank>0 && reef.s[F.TALENT+branch]>=rank,'Both upgrades should be active · '+id)
  }
  assert(reef.q('valid'))
}
test('the public guide lists exactly three verified two-node pairs',()=>{
  assert.equal(guide.length,3)
  for(const entry of guide){
    assert.deepEqual(Object.keys(entry).sort(),['ids','name','tip'])
    assert.equal(entry.ids.length,2)
    assert(entry.name && entry.tip)
  }
})
test('Across the gap · a fan can delay and amplify the new 280-unit link',()=>{
  function listen(fan){
    const r=at('fan')
    assert.equal(r.s[F.DEPTH],0)
    assert(r.do('move',0,300,443));assert(r.do('move',1,580,443))
    const route=()=>r.route(r.coral(0)).nodes
    assert.equal(route().length,1)
    assert(r.do('buy',1))
    active(0,r)
    if(!fan)assert(r.do('change',0,0))
    assert.equal(route()[1].n,1)
    const time=r.s[F.CLOCK]
    assert(r.do('ping',0))
    const hit=gather(r,23).find(([kind,n,,,source])=>kind===E.sound && source===1 && n===1)
    return [hit[2],hit[6]-time]
  }
  assert.deepEqual(listen(false),[4,11])
  assert.deepEqual(listen(true),[6,21])
})
test('Matching forks · tuning both prism neighbors boosts both landings',()=>{
  function listen(same){
    const r=at('stage2')
    r.rest(900)
    assert(r.do('buy',7));assert(r.do('change',0,2))
    active(1,r)
    const children=r.route(r.coral(0)).nodes.filter(n=>n.parent===0)
    assert.equal(children.length,2)
    assert(r.do('pitch',0,4))
    for(const {n} of children)assert(r.do('pitch',n,same?4:3))
    assert(r.do('ping',0))
    return gather(r,14).filter(([kind,,,,source])=>kind===E.sound && source===1).map(e=>e[2])
  }
  assert.deepEqual(listen(false),[15,7,11])
  assert.deepEqual(listen(true),[15,11,17])
})
test('Double landing · two independent sources sound at the same shell on arrival',()=>{
  const r=at('complete')
  assert(r.do('refund',-1))
  for(let j=0;j<11;j++)assert(r.do('buy',4))
  for(let j=0;j<5;j++)assert(r.do('buy',2))
  for(let i=0;i<r.s[F.SIZE];i++)assert(r.do('change',i,5))
  active(2,r)
  const records=gather(r,180)
  const trips=records.filter(([kind,,,,,,time])=>kind===E.swim && time<=r.s[F.CLOCK]-30)
  assert(trips.length>=4)
  for(const [,,,host,,,departure] of trips) {
    const sources=records.filter(([kind,n,light,,,,time])=>kind===E.sound && n===host && light>0 && time===departure+30).map(e=>e[4])
    assert(sources.includes(2) && sources.includes(5))
  }
})
