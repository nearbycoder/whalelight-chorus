import {icon} from '../assets/icons.js'
import {F} from './core.js'
import {branches} from './atlas.js'
import {pieces,finished} from './pieces.js'
export const byId=id=>document.getElementById(id)
export const num=n=>n.toLocaleString('en-US')
export const tiny=n=>n>=1e6?(Math.floor(n/10000)/100)+'M':n>=10000?(Math.floor(n/100)/10)+'k':num(n)
export const cost=(n,food=false)=>'<span class="money '+(food?'mint':'gold')+'">'+icon(food?'food':'light',17)+num(n)+'</span>'
export const duration=t=> (t>=3600?Math.floor(t/3600)+'h ':'')+(t>=60?Math.floor(t%3600/60)+'m ':'')+(t%60&&t<3600?t%60+'s':t<60?'0s':'')
export const action=(target,label,style='secondary',attrs='')=>'<button type="button" data-go="'+target+'" class="'+style+'" '+attrs+'>'+label+'</button>'
export const round=(name,label,glyph=name)=>action(name,icon(glyph),'round','aria-label="'+label+'" title="'+label+'"')
export const put=(element,html)=>{if(element._last!==html){element.innerHTML=html;element._last=html}}
export const set=(id,str)=>{
  const el=byId(id)
  if(el.textContent!==String(str)||el._last!==undefined){
    el.textContent=str
    el._last=undefined
  }
}
export const hidden=(id,bool)=>{const el=byId(id);if(el.hidden!==!!bool)el.hidden=!!bool}
export const cards=(r,b)=>{
  const step=r.s[F.TALENT+b]+1, branch=branches[b]
  return {step,branch,gate:r.q('gate',step),price:r.q('price',b,step),
    can:step<=32&&r.q('gate',step)<=r.s[F.DEPTH]&&r.q('price',b,step)<=r.s[F.LIGHT]}
}
export const taskFor=r=>{
  const s=r.s,d=s[F.DEPTH]
  if(d===6) return ['Play the final call','callinfo']
  if(r.q('ready')) return [d===7?'Claim this variation':'Follow the whale','route']
  if(s[F.PINNED])return [pieces[s[F.PINNED]-1].title,'songbook']
  if(!s[F.SIZE]) return ['Plant your first bell','first']
  if(!s[F.TAPS]) return ['Play the first note','strike']
  if(!s[F.SHOAL]) return ['Hatch a conductor','strike']
  if(!r.q('goal',2)){
    if(d===1)return s[F.RELAY]<2?['Discover Stepping stones','branch:1']:['Link four corals in one wave','route']
    if(d===2)return ['Raise two corals to growth 3','care']
    if(d===3)return ['Grow in all three habitats','route']
    if(d===4)return s[F.VOICE]<1?['Discover Duet','branch:7']:['Release a full Chorus','chorus']
    if(d===5)return ['Grow a reef of five corals','plant']
    if(d===7)return [['Release Chorus three times','Play 12 new syncs','Link all three habitats 8 times','Make 30 school journeys'][s[F.VARIANT]],'route']
  }
  if(!r.q('goal',3)){
    if(d===0)return ['Plant a second coral','plant']
    if(d===1)return ['Hatch a second conductor','school']
    if(d===2)return ['Grow a second species','branch:2']
    if(d===3||d===7)return ['Welcome a visitor','visitor']
    if(d===4)return ['Graft, hatch five or link eight','route']
    if(d===5)return ['Raise three corals to growth 3','care']
  }
  if(!r.q('goal',1))return [d===0?'Discover your first upgrade':'Upgrades · '+r.q('ranks')+' of '+r.q('study'),'grow']
  const song=tiny(s[F.SONG])+' / '+tiny(r.q('target'))+' song'
  if(d>=1&&finished(r)<F.PIECES)return [song+' · Songbook','songbook']
  return [song,'route']
}
