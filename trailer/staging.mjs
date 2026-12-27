// Staging for the film and stills. Every shot starts from an actual game
// save. The player uses the same free Move and Care actions to arrange the
// corals. No currency, ranks, music, timers or discoveries are injected.
import assert from 'node:assert/strict'
import {at} from '../tests/fixtures.mjs'
import {F} from '../play/core.js'

function arrange(r,positions){
  const pending=new Set(positions.map((_,i)=>i))
  let turns=0
  while(pending.size){
    assert(++turns<100,'Not enough room for this layout')
    let stuck=true
    for(const i of pending){
      const {x,y}=r.coral(i),[u,v]=positions[i]
      if((u===x&&v===y)||r.do('move',i,u,v)){
        pending.delete(i)
        stuck=false
      }
    }
    if(stuck){
      // Slide the obstructing piece into an unoccupied corner, then retry.
      const i=pending.values().next().value
      const {x,y}=r.coral(i)
      for(let u=0;u<=900&&stuck;u+=60)for(let v=0;v<=520&&stuck;v+=60){
        if(Math.hypot(u-x,v-y)<115||positions.some(([a,b])=>Math.hypot(a-u,b-v)<109))continue
        if(r.do('move',i,u,v))stuck=false
      }
      assert(!stuck)
    }
  }
  return r
}
function setSpecies(r,i,t,other=-1){
  if(r.coral(i).t!==t)assert(r.do('change',i,t))
  if(r.coral(i).mate!==other+1)assert(r.do('graft',i,other))
}
function charge(r){
  if((r.s[F.AUTO]&8)!==0)assert(r.do('auto',3))
  for(let i=0;r.s[F.BLOOM]<6&&i<8;i++){
    r.step(34)
    assert(r.do('ping',i%r.s[F.SIZE]))
  }
  assert.equal(r.s[F.BLOOM],6)
  return r
}

const line=[
  [450,268],[212,138],[660,177],[420,49],[85,344],
  [835,362],[212,449],[607,428],[49,99],[836,67],
  [375,461],[740,498],[281,280],[771,222],[70,493],[586,28]
]
export function staging(name){
  if(name==='bright'||name==='school'||name==='vault'){
    const r=at(name==='vault'?'stage4':'stage5')
    arrange(r,line.slice(0,r.s[F.SIZE]))
    const colors=[[1,4],[0,2],[3,4],[0,3],[5,0],[2,3],[3,2],[4,5],[0,4],[4,2],[1,3],[5,1],[2,5],[0,5],[1,0],[1,2]]
    for(let i=0;i<r.s[F.SIZE];i++)setSpecies(r,i,...colors[i])
    charge(r)
    return r
  }
  if(name==='duet'||name==='shop'||name==='fan'||name==='split'){
    const r=at('four')
    arrange(r,[[450,277],[278,184],[623,184],[450,496]])
    if(name==='fan'||name==='split'){
      assert(r.do('buy',2))
      if(name==='split')assert(r.do('buy',2))
      setSpecies(r,0,name==='fan'?1:2)
    }
    return r
  }
  if(name==='move'||name==='shoal'||name==='craft'){
    const r=at('stage3')
    arrange(r,[[462,304],[282,178],[594,123],[372,31],[83,299],[792,314],[252,435],[624,460],[95,69],[828,71]])
    const colors=[2,0,4,1,0,1,3,0,4,5]
    for(let i=0;i<colors.length;i++)setSpecies(r,i,colors[i])
    if(name==='craft')setSpecies(r,0,3)
    return r
  }
  if(name==='splitter'){
    const r=at('stage2')
    arrange(r,[[450,282],[264,224],[638,224],[450,44],[90,369],[812,369],[450,493]])
    for(const [i,t] of [2,1,3,0,2,0,1].entries())setSpecies(r,i,t)
    return charge(r)
  }
  if(name==='call'){
    const r=at('stage6')
    for(const [i,t] of [[1,0],[4,5],[6,2],[8,1],[13,4]])setSpecies(r,i,t)
    return r
  }
  return at(name)
}
