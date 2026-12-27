import test from 'node:test'
import assert from 'node:assert/strict'
import {at,scenesForTest} from './fixtures.mjs'
import {mod} from './voyage.mjs'
import {F,Reef,polyp,fin} from '../play/core.js'
import {pack,unpack,SAVE,BACK,LIFE,PREF,Harbor,elapsed,preferences,MAX_FILE,hasReef} from '../play/save.js'

class MemoryStore{
  map=new Map()
  setItem(k,v){this.map.set(k,String(v))}
  getItem(k){return this.map.get(k)??null}
}

test('freestanding WASM with the documented ABI and exact layout',()=>{
  assert.deepEqual(WebAssembly.Module.imports(mod),[])
  for(const name of ['game_act','game_init','game_step','game_query','game_trace','game_size','game_restore','game_rest'])
    assert(WebAssembly.Module.exports(mod).some(e=>e.kind==='function' && e.name===name))
  const game=at('new')
  assert.equal(game.len,F.COUNT)
  assert.equal(game.snapshot().length,F.PERSIST)
  assert.equal(game.q('valid'),1)
  assert.equal(game.s[F.VERSION],1)
  for(const n of [-1,72001])assert.equal(game.step(n),0)
})

test('every checkpoint round-trips through the same validated export used by the game',()=>{
  for(const key of ['new',...Object.keys(scenesForTest())]){
    const r=at(key), stamp=1800000000000
    const file=pack(r,stamp)
    assert(file.length<MAX_FILE)
    const restored=unpack(mod,file)
    assert.equal(restored.at,stamp)
    assert.deepEqual(restored.reef.snapshot(),r.snapshot(),key)
    const again=restored.reef
    assert(again.step(500))
    assert.equal(again.q('valid'),1)
  }
})
test('Continue uses the same slot order as the game, including just after a reset',()=>{
  const store=new MemoryStore()
  assert.equal(hasReef(store),false)
  const playing=pack(at('stage4'))
  store.setItem(LIFE,playing)
  store.setItem(BACK,'{')
  assert.equal(hasReef(store),true)
  store.setItem(BACK,pack(at('new')))
  assert.equal(hasReef(store),false)
  store.setItem(SAVE,playing)
  assert.equal(hasReef(store),true)
  const harbor=new Harbor(mod,store)
  harbor.load()
  assert(harbor.save(at('new')))
  assert.equal(store.getItem(BACK),playing)
  assert.equal(hasReef(store),false)
  store.setItem(SAVE,'broken')
  assert.equal(hasReef(store),true)
})
test('manual import rejects changed, truncated, oversized or unrelated files',()=>{
  const file=pack(at('stage4')), raw=JSON.parse(file)
  for(const bad of ['',null,'null','{}','{','[]',file.slice(0,-1),file+' '.repeat(MAX_FILE),
    JSON.stringify({...raw,version:4}),JSON.stringify({...raw,check:''}),JSON.stringify({...raw,at:-1}),
    JSON.stringify({...raw,state:[1]}),JSON.stringify({...raw,state:raw.state.map((x,i)=>i===2?x+1:x)})])
    assert.throws(()=>unpack(mod,bad))
  assert.throws(()=>new Reef(mod,[0]))
})
test('even a fresh checksum cannot bypass Blood save validation',()=>{
  for(const [idx,invalid] of [
    [F.SIZE,10],[F.DEPTH,9],[F.VERSION,2],[F.DEPTH,7],[F.SHOAL,3],[F.SPENT,1],[F.GARDEN,32],
    [F.CLOCK,500000005],[F.TAPS,0],[F.ENCYC,0],[F.STAR,1],[F.NEXT_STAR,1200],[F.INVITE,33],
    [F.VISITOR,6],[F.BLOOM,7],[F.SONG,-1],[F.CHANGE,701],[F.GROWTH,91],[F.LIGHT,234555],
    [F.TIDE,1],[F.RELAX,2],[F.BREATH,5],[F.MELODY+3,88],[F.BADGES,16],[F.BEST_STREAK,F.LIMIT+1],
    [F.AUTO,128],[F.RELAY,.6],[F.FOOD,Number.NaN],[F.GUEST_LOG,128],[F.HISTORY+1,55555],
    [polyp(1)+F.PX,901],[polyp(0)+F.PY,521],[polyp(0)+F.TYPE,2],[polyp(2)+F.LEVEL,0],
    [polyp(0)+F.MATE,4],[polyp(5)+F.MATE,2],[polyp(0)+F.ATTUNE,10],[polyp(1)+F.TAG,3],
    [fin(0)+F.HOST,4],[fin(0)+F.HOME,8],[fin(1)+F.FROM,4],[fin(1)+F.CYCLE,0],[fin(1)+F.TRACK,1],
    [fin(2)+F.TRACK,1000],[fin(2)+F.HOME,1000],[fin(1)+F.SCHOOL_PERIOD,0]
  ]){
    const r=at('four')
    const bad=r.snapshot()
    bad[idx]=invalid
    assert.throws(()=>unpack(mod,pack({snapshot:()=>bad})),idx+' → '+invalid)
  }
  const mixed=at('four').snapshot()
  for(const key of [F.PX,F.PY])mixed[polyp(2)+key]=mixed[polyp(1)+key]
  assert.throws(()=>new Reef(mod,mixed))
})
test('offline harvest is linear, capped and does not auto-purchase or progress quests',()=>{
  assert.equal(elapsed(1500,1200),0)
  assert.equal(elapsed(1500,4700),3)
  const blank=at('new')
  assert.deepEqual(blank.rest(7201),{seconds:7200,food:0,light:0})
  for(const [key,cap] of [['dulse',7200],['stage2',14400],['stage6',28800],['complete',28800]]){
    for(const duration of [0,45,60,651,cap,cap*2,1e14]){
      const r=at(key), s=r.s
      const before=r.snapshot()
      const light=r.q('nightLight'),food=r.q('nightFood'),seconds=Math.min(cap,duration)
      assert.equal(r.q('cap'),cap)
      const gain=r.rest(duration)
      assert.deepEqual(gain,{seconds,light:Math.floor(light*seconds/60),food:Math.floor(food*seconds/60)})
      for(let j=0;j<before.length;j++){
        const v=before[j]+([F.EARNED,F.LIGHT].includes(j)?gain.light:j===F.FOOD?gain.food:0)
        assert.equal(s[j],v)
      }
      assert(r.q('valid'))
    }
  }
})
test('a call is safe to leave and never accumulates background rewards',()=>{
  const r=at('stage6')
  r.do('call');r.do('ping',r.s[F.MELODY])
  assert.equal(r.s[F.CALL_INDEX],1)
  const before=r.snapshot()
  assert.deepEqual(r.rest(600),{seconds:0,food:0,light:0})
  assert.deepEqual(r.snapshot(),before)
  const restored=unpack(mod,pack(r)).reef
  assert.equal(restored.s[F.CALL_READY],0)
  assert.equal(restored.s[F.DEPTH],6)
  assert.equal(restored.q('valid'),1)
  assert(restored.do('call'))
})
test('stale writer blocked, backup recovered, recovery copy remains separate',()=>{
  const mem=new MemoryStore()
  const a=new Harbor(mod,mem),r=a.load().reef
  assert.equal(a.save(r,100),true)
  const b=new Harbor(mod,mem),copy=b.load().reef
  assert(r.do('plant',210,303,0))
  assert.equal(a.save(r,200),true)
  assert.equal(a.protect(r,201),true)
  assert.equal(b.save(copy,220),false)
  assert.equal(b.blocked,true)
  assert.equal(unpack(mod,mem.getItem(SAVE)).at,200)
  assert.equal(unpack(mod,mem.getItem(BACK)).at,100)
  assert.equal(unpack(mod,mem.getItem(LIFE)).at,201)
  assert.equal(b.save(copy,230,true),true)
  assert.equal(b.blocked,false)
  mem.setItem(SAVE,'incomplete')
  const c=new Harbor(mod,mem),recovered=c.load()
  assert.equal(recovered.at,200);assert(recovered.recovered)
  assert(c.save(recovered.reef,500))
  assert.equal(c.rollback().at,201)
  mem.setItem(SAVE,'bad');mem.setItem(BACK,'bad')
  assert.equal(c.load().at,201)
  mem.setItem(LIFE,'bad')
  assert(c.load().corrupt)
})
test('storage refusal and corrupt settings are survivable',()=>{
  const fail=()=>{throw Error('Storage is off.')}
  for(const backend of [null,{getItem:fail,setItem:fail}]){
    const h=new Harbor(mod,backend),r=h.load().reef
    assert(r.q('valid'));assert(!h.save(r));assert(h.dry)
    h.protect(r);assert(h.rollback().reef.q('valid'))
  }
  const mem=new MemoryStore()
  const defaults=preferences(mem,true)
  assert.equal(defaults.still,true);assert.equal(defaults.dim,true)
  mem.setItem(PREF,'{bad')
  assert.deepEqual(preferences(mem,true),defaults)
  mem.setItem(PREF,JSON.stringify({music:99999,effects:'1',speech:-1,mute:1,quality:3,contrast:true,hold:true}))
  assert.deepEqual(preferences(mem,true),{...defaults,contrast:true,hold:true})
})
